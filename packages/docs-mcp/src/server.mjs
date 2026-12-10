import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import packageInfo from '../package.json' with { type: 'json' }
import { createReferenceCatalog } from './catalog.mjs'

const catalog = await createReferenceCatalog(process.argv.slice(2))
const server = new McpServer({ name: catalog.packageName, version: packageInfo.version })
const scope = {
  version: z.string().min(1).describe('Exact package version from list_versions'),
  locale: z.enum(['zh-CN', 'en-US']).default('zh-CN'),
}
const component = z.string().min(1).describe('Component id from search_components')
const text = value => ({ type: 'text', text: value })
const result = (value, { version, locale }) => ({
  content: [text(value), text(`${catalog.packageName}@${version} (${locale})`)],
})

server.registerTool('list_versions', {
  description: 'List the React package versions and languages in the configured documentation builds.',
  inputSchema: {},
}, () => ({
  content: [text(JSON.stringify({ package: catalog.packageName, releases: catalog.listVersions() }))],
}))

server.registerTool('search_components', {
  description: 'Find component ids by name, title or literal documentation keyword. Omit query to list all components.',
  inputSchema: { ...scope, query: z.string().default('') },
}, async input => {
  const rows = await catalog.searchComponents(input.version, input.locale, input.query)
  return result(rows.map(({ id, title }) => id + ' — ' + title).join('\n') || 'No matching component.', input)
})

server.registerTool('get_component', {
  description: 'Read a component’s React API reference and example links from the selected version.',
  inputSchema: { ...scope, component },
}, async input => {
  const page = await catalog.getComponent(input.version, input.locale, input.component)
  return result(page.markdown, input)
})

server.registerTool('get_demo', {
  description: 'Read the same standalone React TSX, including imports, that the documentation page copies. Use an example path from get_component.',
  inputSchema: { ...scope, component, source: z.string().min(1) },
}, async input => result(await catalog.getDemo(input.version, input.locale, input.component, input.source), input))

server.registerTool('search_practices', {
  description: 'Find business scenarios for a version by title or workflow keyword.',
  inputSchema: { ...scope, query: z.string().default('') },
}, async input => {
  const rows = await catalog.searchPractices(input.version, input.locale, input.query)
  return result(rows.map(({ id, title }) => id + ' — ' + title).join('\n') || 'No matching business scenario.', input)
})

server.registerTool('get_practice', {
  description: 'Read the business scenario and its standalone TSX for the selected version and locale.',
  inputSchema: { ...scope, practice: z.string().min(1).describe('Scenario id from search_practices') },
}, async input => {
  const page = await catalog.getPractice(input.version, input.locale, input.practice)
  const response = result(page.markdown, input)
  for (const { source, content } of page.files) response.content.push(text(source), text(content))
  return response
})

await server.connect(new StdioServerTransport())
