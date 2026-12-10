import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createStandaloneDemoSource, demoSourceModules, standaloneDemoSources } from '../vite.mjs'

test('adds imports for JSX without replacing authored TypeScript or repeating style imports', async () => {
  const authored = 'export default function Example(): React.ReactNode { return <BrandIcon /> }\n'
  const imports = 'import { Icon as BrandIcon } from "@example/icons-react";\n'
  const style = 'import "@example/icons-react/style.css";\n'
  const standalone = createStandaloneDemoSource([{}, { transform: { handler(code) {
    assert.match(code, /\w*jsx\(BrandIcon/)
    return { code: imports + style + style + code }
  } } }])

  assert.equal(await standalone(authored, '/example.en-US.tsx'), imports + style + authored)
})

test('preserves the standalone source verbatim when no imports are needed', async () => {
  const authored = 'export default function Example() { return <button>保存</button> }\n'
  const standalone = createStandaloneDemoSource({ transform() {} })
  assert.equal(await standalone(authored, '/example.zh-CN.tsx'), authored)
})

test('isolates auto-import discovery so earlier examples cannot reorder later imports', async () => {
  const standalone = createStandaloneDemoSource(() => {
    const discovered = new Set()
    return { transform(code) {
      const names = code.match(/Brand(?:Button|Input)/g) ?? []
      names.forEach(name => discovered.add(name))
      const imports = [...discovered].filter(name => names.includes(name))
        .map(name => `import { ${name} } from "@example/ui-react";\n`).join('')
      return imports + code
    } }
  })
  const authored = 'export default function Demo() { return <BrandButton><BrandInput /></BrandButton> }\n'
  const first = await standalone(authored, '/demo.en-US.tsx')
  const [other, second] = await Promise.all([
    standalone('export default function Other() { return <BrandInput /> }\n', '/other.en-US.tsx'),
    standalone(authored, '/demo.en-US.tsx'),
  ])
  assert.equal(second, first)
  assert.match(first, /import \{ BrandButton \}[^\n]+\nimport \{ BrandInput \}/)
  assert.doesNotMatch(other, /BrandButton/)
})

test('serves standalone raw sources only from the site source and docs directories', async () => {
  const root = await mkdtemp(join(tmpdir(), 'standalone-example-'))
  try {
    const file = join(root, 'docs', 'example.en-US.tsx')
    await mkdir(join(root, 'docs'))
    await writeFile(file, '<BrandButton />', 'utf8')
    const plugin = standaloneDemoSources(async source => 'import "./style";\n' + source)
    plugin.configResolved({ root })
    const watched = []
    const load = id => plugin.load.call({ addWatchFile: path => watched.push(path) }, id)
    assert.equal(await load(file), undefined)
    assert.equal(await load(join(root, '..', 'other.tsx?raw')), undefined)
    assert.equal(await load(file + '?raw'), 'export default ' + JSON.stringify('import "./style";\n<BrandButton />'))
    assert.deepEqual(watched, [file])

    const customPlugin = standaloneDemoSources(async source => 'import "./style";\n' + source, { query: '?standalone' })
    customPlugin.configResolved({ root })
    const loadCustom = id => customPlugin.load.call({ addWatchFile() {} }, id)
    assert.equal(await loadCustom(file + '?raw'), undefined)
    assert.equal(await loadCustom(file + '?standalone'), 'export default ' + JSON.stringify('import "./style";\n<BrandButton />'))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('registers all configured resolver identifiers globally even when unused in existing demos', async () => {
  const root = await mkdtemp(join(tmpdir(), 'demo-globals-'))
  try {
    await mkdir(join(root, 'src'))
    const file = join(root, 'src', 'Link.en-US.tsx')
    await writeFile(file, 'export default function Demo() { return <CLink /> }', 'utf8')
    const resolveComponent = name => ({
      CLink: { from: '@example/ui-react/link', name: '_LinkComponent', sideEffects: ['@example/ui-react/link/style'] },
      CIconHome: { from: '@example/icons-react/icon-home', name: 'IconHome', sideEffects: ['@example/icons-react/style.css'] },
    }[name])
    const plugin = demoSourceModules(resolveComponent, { identifiers: ['CLink', 'CIconHome'] })
    plugin.configResolved({ root })
    const resolvedId = plugin.resolveId('virtual:demo-source-modules')
    const code = plugin.load.call({
      addWatchFile() {},
      parse: () => ({ type: 'Program', body: [{ type: 'Identifier', name: 'CLink' }] }),
    }, resolvedId)
    assert.match(code, /@example\/ui-react\/link/)
    assert.match(code, /@example\/icons-react\/icon-home/)
    assert.match(code, /@example\/icons-react\/style\.css/)
    assert.match(code, /"CIconHome": m\d+\["IconHome"\]/)
    assert.match(code, /"CLink": m\d+\["_LinkComponent"\]/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
