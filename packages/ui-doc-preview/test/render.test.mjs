import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DemoPreview, DemoSource, DemoWorkspace } from '../dist/index.js'
test('SSR preview renders the demo with a collapsed source panel', () => {
 const html=renderToStaticMarkup(createElement(DemoPreview,{title:'Button',source:'<Button />'},createElement('button',null,'Submit')))
 assert.match(html,/<button>Submit<\/button>/)
 assert.ok(!html.includes("<pre"))
 assert.match(html,/aria-expanded="false"/)
 assert.match(html,/class="dsr-actions"/)
 assert.doesNotMatch(html,/dsr-actions--sticky/)
})

test('renders the localized disclosure and a non-submitting copy button only for source examples', () => {
  for (const [locale, summary, copy] of [['zh-CN', '查看源码', '复制源码'], ['en-US', 'View source', 'Copy source']]) {
    const render = source => renderToStaticMarkup(createElement(DemoPreview, { title: 'Demo', source, locale }, 'Preview'))
    const html = render('line1\nline2\n')
    assert.ok(html.includes('aria-label="' + summary + '"'))
    assert.ok(html.includes('aria-label="' + copy + '"'))
    assert.ok(!html.includes('<code>'))
    assert.ok(!render(undefined).includes('<button'))
  }
})

test('highlights TypeScript and JSX while preserving the original source text', () => {
  const source = 'type Label = string\nconst label: Label = "A & B"\n\nexport default () => <Tag>{label}</Tag>\n'
  const html = renderToStaticMarkup(createElement(DemoSource, { source }))
  assert.match(html, /class="dsr-actions dsr-actions--sticky"/)
  const code = html.match(/<code>([\s\S]*?)<\/code>/)[1]
  assert.match(code, /dsr-token-keyword/)
  assert.match(code, /dsr-token-tag/)
  assert.match(code, /dsr-token-string/)
  const text = code.replace(/<[^>]*>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&')
  assert.equal(text, source)
})

test('edit and preview links use the card path when localized sources are identical', () => {
  const source = 'export default function Demo() { return null }'
  const files = { '/src/A.en-US.tsx': source, '/src/B.en-US.tsx': source }
  const html = renderToStaticMarkup(createElement(DemoWorkspace, {
    files, loadModules: async () => ({}), wrapDemo: demo => demo,
  }, ...Object.keys(files).map(sourcePath =>
    createElement(DemoSource, { key: sourcePath, sourcePath, source, locale: 'en-US' })
  )))
  const targets = [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => {
    const query = new URL(href.replaceAll('&amp;', '&'), 'https://example.test/en-US/').searchParams
    return [query.get('demo'), query.get('mode'), query.get('dir')]
  })
  assert.deepEqual(targets, Object.keys(files).flatMap(path => [[path, 'edit', 'ltr'], [path, 'preview', 'ltr']]))
})

test('renders authored source when copySource differs from displayed source', () => {
  const source = 'export default function Demo() { return <CLink>Site</CLink> }\n'
  const copySource = 'import { Link as CLink } from "@example/ui-react/link";\n' + source
  const html = renderToStaticMarkup(createElement(DemoSource, { source, copySource }))
  assert.doesNotMatch(html, /import/)
  assert.match(html, /CLink/)
})

test('renders loading placeholder for non-collapsible lazy loadSource before client fetch', () => {
  const html = renderToStaticMarkup(createElement(DemoSource, {
    loadSource: async () => 'export default () => null',
    sourcePath: '/src/button/__demos__/Basic.zh-CN.tsx',
    locale: 'zh-CN',
  }))
  assert.match(html, /正在加载源码/)
})
