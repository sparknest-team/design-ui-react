import assert from 'node:assert/strict'
import { access, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { buildLibrary } from '../src/index.mjs'

test('builds a standalone library from its own config outside the caller workspace', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'react-library-build-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const write = (file, source) => writeFile(path.join(root, file), source)
  await mkdir(path.join(root, 'src/example/style'), { recursive: true })
  await symlink(path.resolve(import.meta.dirname, '../../../node_modules'), path.join(root, 'node_modules'), 'dir')
  await write('package.json', JSON.stringify({ name: 'fixture-ui-react', type: 'module', peerDependencies: { react: '^19' } }))
  await write('tsconfig.json', JSON.stringify({
    compilerOptions: { module: 'esnext', moduleResolution: 'bundler', target: 'es2022', strict: true, types: ['react'] },
    include: ['src/**/*.ts'],
  }))
  await write('src/index.ts', "export { Example } from './example/index'\n")
  await mkdir(path.join(root, 'src/locale'))
  await write('src/locale/index.ts', "export const locale = 'en-US'\n")
  await write('src/example/index.ts', "import { createElement } from 'react'; export const Example = (props?: { text?: string }) => createElement('span', null, props?.text ?? 'Example')\n")
  await write('src/example/style/index.less', '.example { color: red; }')
  await mkdir(path.join(root, 'src/utilities/style'), { recursive: true })
  await write('src/utilities/style/index.less', '.utility { display: flex; }')
  await buildLibrary({
    root, tsconfig: 'tsconfig.json', components: ['example'], modules: ['locale'],
    styleImports: { example: ['./index.less'], utilities: ['./index.less'] },
    fullStyleImports: ['../example/style/index.less', '../utilities/style/index.less'],
  })
  for (const entry of ['index', 'example/index']) {
    for (const extension of ['js', 'cjs', 'd.ts', 'd.cts']) {
      assert.match(await readFile(path.join(root, 'es', entry + '.' + extension), 'utf8'), /Example/)
    }
  }
  const output = path.join(root, 'es')
  for (const file of await readdir(output, { recursive: true })) {
    if (/\.c?js$/.test(file)) {
      assert.doesNotMatch(await readFile(path.join(output, file), 'utf8'), /\?\.|\?\?/, file)
    }
  }
  for (const ext of ['js', 'cjs', 'd.ts']) {
    assert.match(await readFile(path.join(root, 'es/locale/index.' + ext), 'utf8'), /locale/)
  }
  await assert.rejects(access(path.join(root, 'es/locale/style.css')), { code: 'ENOENT' })
  await assert.rejects(access(path.join(root, 'es/utilities/index.js')), { code: 'ENOENT' })
  assert.match(await readFile(path.join(root, 'es/utilities/style/index.js'), 'utf8'), /import "\.\.\/style\.css"/)
  assert.equal(await readFile(path.join(root, 'es/utilities/style/index.d.cts'), 'utf8'), 'export {};\n')
  assert.match(await readFile(path.join(root, 'es/utilities/style.css'), 'utf8'), /\.utility/)
  for (const css of ['style.css', 'example/style.css']) {
    assert.match(await readFile(path.join(root, 'es', css), 'utf8'), /\.example/)
  }
})
