import assert from 'node:assert/strict'
import { appendFile, mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { createReferenceCatalog } from '../src/catalog.mjs'

const entry = fileURLToPath(new URL('../src/server.mjs', import.meta.url))
const sourcePath = '../examples/select/basic.en-US.tsx'
const name = '@cedar-design/ui-react'

async function fixture(site, version, locale, text, packageName = name) {
  const base = join(site, 'reference', version, locale)
  const filename = `basic.${locale}.tsx`
  await mkdir(join(base, 'components'), { recursive: true })
  await mkdir(join(base, 'examples', 'select'), { recursive: true })
  await writeFile(join(base, 'index.md'), `# ${packageName}\n- [Select](components/select.md)\n- [Button](components/button.md)\n`)
  await writeFile(join(base, 'components', 'select.md'), `# Select\n\n${text}\n\n[Example](../examples/select/${filename})\n`)
  await writeFile(join(base, 'components', 'button.md'), '# Button\n\nUnrelated\n')
  await writeFile(join(base, 'examples', 'select', filename), `export const code = "${text}";\n`)
}

test('queries independently configured versions and serves only the selected locale’s linked source', async () => {
  const work = await mkdtemp(join(tmpdir(), 'react-docs-mcp-'))
  const first = join(work, 'older')
  const current = join(work, 'current')
  try {
    await fixture(first, '0.1.0-alpha.0', 'en-US', 'Pick a port')
    await fixture(current, '0.2.0', 'zh-CN', '选择设备')
    await fixture(current, '0.2.0', 'en-US', 'Pick a device')
    const practiceRoot = join(current, 'reference', '0.2.0', 'en-US')
    await mkdir(join(practiceRoot, 'practices'))
    await mkdir(join(practiceRoot, 'examples', 'practices'))
    await appendFile(join(practiceRoot, 'index.md'), '- [Multi-step form](practices/form.md)\n')
    await writeFile(join(practiceRoot, 'practices', 'form.md'), '# Multi-step form\n\nSave a draft.\n[Example](../examples/practices/Form.en-US.tsx)\n')
    await writeFile(join(practiceRoot, 'examples', 'practices', 'Form.en-US.tsx'), 'export const practice = "Draft";\n')
    const client = new Client({ name: 'react-docs-test', version: '1.0.0' })
    try {
      await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry, first, current] }))
      const { tools } = await client.listTools()
      assert.deepEqual(
        tools.map((tool) => tool.name).sort(),
        [
          'generate_theme_from_seed',
          'get_component',
          'get_demo',
          'get_practice',
          'list_versions',
          'search_components',
          'search_practices',
        ],
      )
      const call = (name, args = {}) => client.callTool({ name, arguments: args })
      const generatedTheme = JSON.parse(
        (await call('generate_theme_from_seed', { primary: '#eaff68', accent: '#816ce0', radius: 'pill' })).content[0]
          .text,
      )
      assert.equal(generatedTheme['--c-sys-color-action-primary'], '#eaff68')
      assert.equal(generatedTheme['--c-sys-color-content-on-action'], '#1d2129')
      const versions = JSON.parse((await call('list_versions')).content[0].text)
      assert.deepEqual(versions, {
        package: name,
        releases: [
          { version: '0.2.0', locales: ['zh-CN', 'en-US'] },
          { version: '0.1.0-alpha.0', locales: ['en-US'] },
        ],
      })
      const scenario = { version: '0.2.0', locale: 'en-US' }
      const practices = await call('search_practices', { ...scenario, query: 'draft' })
      assert.equal(practices.content[0].text, 'form — Multi-step form')
      const practice = await call('get_practice', { ...scenario, practice: 'form' })
      assert.equal(practice.content.at(-1).text, 'export const practice = "Draft";\n')
      const missingPractice = await call('get_practice', { ...scenario, locale: 'zh-CN', practice: 'form' })
      assert.equal(missingPractice.isError, true)
      const older = { version: '0.1.0-alpha.0', locale: 'en-US' }
      const model = { ...older, component: 'select' }
      const found = await call('search_components', { ...older, query: 'port' })
      assert.equal(found.content[0].text, 'select — Select')
      const page = await call('get_component', model)
      assert.match(page.content[0].text, /Pick a port/)
      assert.ok(page.content[0].text.includes(sourcePath))
      const code = await call('get_demo', { ...model, source: sourcePath })
      assert.equal(code.content[0].text, 'export const code = "Pick a port";\n')
      assert.equal(code.content[1].text, name + '@0.1.0-alpha.0 (en-US)')
      const chinese = await call('get_component', { version: '0.2.0', component: 'select' })
      assert.match(chinese.content[0].text, /选择设备/)
      const wrongLocale = await call('get_component', { ...model, locale: 'zh-CN' })
      assert.equal(wrongLocale.isError, true)
      const wrongVersion = await call('get_component', { ...model, version: '1.0.0' })
      assert.equal(wrongVersion.isError, true)
      const unrelated = await call('get_demo', { ...model, component: 'button', source: sourcePath })
      assert.equal(unrelated.isError, true)
    } finally {
      await client.close()
    }
    await fixture(join(work, 'maple'), '1.0.0', 'en-US', 'Mobile', '@maple-design/ui-react')
    await assert.rejects(createReferenceCatalog([first, current, join(work, 'maple')]), /single React package/)
  } finally {
    await rm(work, { recursive: true, force: true })
  }
})
