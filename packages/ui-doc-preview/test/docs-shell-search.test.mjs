import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DemoSource, DemoWorkspace, DocsNavigation, DocsSearch, DocsShell } from '../dist/index.js'
import { localizedDocsPages } from '../vite.mjs'

test('DocsShell renders accessible skip link and #main-content landmark', () => {
  const htmlZh = renderToStaticMarkup(
    createElement(
      DocsShell,
      {
        locale: 'zh-CN',
        header: createElement('header', null, 'Header'),
        sidebar: createElement('aside', null, 'Sidebar'),
      },
      createElement('article', null, 'Body'),
    ),
  )
  assert.match(htmlZh, /class="ds-skip-link"/)
  assert.match(htmlZh, /href="#main-content"/)
  assert.match(htmlZh, /跳至主要内容/)
  assert.match(htmlZh, /<main id="main-content" tabindex="-1"/)

  const htmlEn = renderToStaticMarkup(createElement(DocsShell, { locale: 'en-US' }, 'Content'))
  assert.match(htmlEn, /Skip to main content/)
})

test('DocsSearch renders localized trigger button only when items or searchIndexUrl is provided', () => {
  assert.equal(renderToStaticMarkup(createElement(DocsSearch, { locale: 'zh-CN' })), '')

  const zhHtml = renderToStaticMarkup(
    createElement(DocsSearch, {
      locale: 'zh-CN',
      items: [{ path: '/zh-CN/components/button', title: 'Button 按钮', lang: 'zh-CN' }],
    }),
  )
  assert.match(zhHtml, /class="ds-search-trigger"/)
  assert.match(zhHtml, /class="ds-search-trigger__icon"/)
  assert.match(zhHtml, /class="ds-search-trigger__label"/)
  assert.match(zhHtml, /搜索/)
  assert.match(zhHtml, /⌘K/)

  const enHtml = renderToStaticMarkup(
    createElement(DocsSearch, {
      locale: 'en-US',
      searchIndexUrl: '/__docs-search.json',
    }),
  )
  assert.match(enHtml, /Search/)

  const navHtml = renderToStaticMarkup(
    createElement(
      DocsNavigation,
      {
        label: '主导航',
        className: 'site-tabs',
        sidebar: createElement('div', null, 'Drawer sidebar'),
        extras: createElement('div', null, 'Drawer extras'),
      },
      createElement('a', { href: '/zh-CN/components/button/' }, '组件'),
    ),
  )
  assert.match(navHtml, /class="dsr-navigation-toggle"/)
  assert.match(navHtml, /class="dsr-navigation-drawer"/)
  assert.doesNotMatch(navHtml, /Drawer sidebar/)
  assert.doesNotMatch(navHtml, /Drawer extras/)
})

test('localizedDocsPages verifies component examples and emits localized static route HTML', async () => {
  const root = await mkdtemp(join(tmpdir(), 'localized-docs-pages-'))
  try {
    await mkdir(join(root, 'src', 'button', '__demos__'), { recursive: true })
    await writeFile(join(root, 'src', 'button', '__demos__', 'basic.zh-CN.tsx'), 'export default () => null\n')
    await writeFile(join(root, 'src', 'button', '__demos__', 'basic.en-US.tsx'), 'export default () => null\n')

    const plugin = localizedDocsPages({
      languages: ['zh-CN', 'en-US'],
      componentPaths: ['button'],
      guidePaths: ['guide/quick-start'],
      examplesDir: 'src',
      examplesPattern: (lang) => `*/__demos__/*.${lang}.tsx`,
      siteTitle: 'Test React Docs',
    })
    plugin.configResolved({ root, base: './' })

    const emitted = new Map()
    const bundle = {
      'index.html': {
        type: 'asset',
        source: '<!doctype html><html lang="zh-CN"><head><title>Test</title><script src="./assets/app.js"></script></head><body><div id="root"></div></body></html>',
      },
    }
    plugin.generateBundle.handler.call(
      {
        emitFile(asset) {
          emitted.set(asset.fileName, asset.source)
        },
      },
      {},
      bundle,
    )

    assert.equal(emitted.size, 6)
    assert.ok(emitted.get('zh-CN/index.html'))
    assert.ok(emitted.get('en-US/index.html'))
    const enButton = emitted.get('en-US/components/button/index.html')
    assert.ok(enButton)
    assert.match(enButton, /<html lang="en-US">/)
    assert.match(enButton, /<title>Button \| Test React Docs<\/title>/)
    assert.match(enButton, /<meta name="description"/)
    assert.match(enButton, /<div id="root"><main id="main-content" class="ds-main ds-ssr-content"><article class="ds-md-doc"><h1 class="ds-md-heading ds-md-h1">Button<\/h1>/)
    assert.match(enButton, /src="\.\.\/\.\.\/\.\.\/assets\/app\.js"/)

    const zhGuide = emitted.get('zh-CN/guide/quick-start/index.html')
    assert.ok(zhGuide)
    assert.match(zhGuide, /<html lang="zh-CN">/)
    assert.match(zhGuide, /<title>Quick Start \| Test React Docs<\/title>/)
    assert.match(zhGuide, /src="\.\.\/\.\.\/\.\.\/assets\/app\.js"/)

    const missingPlugin = localizedDocsPages({
      languages: ['en-US'],
      componentPaths: ['missing-comp'],
      examplesDir: 'src',
    })
    missingPlugin.configResolved({ root, base: './' })
    assert.throws(
      () => missingPlugin.generateBundle.handler.call({ emitFile() {} }, {}, bundle),
      /Missing en-US documentation examples for missing-comp/,
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('DemoWorkspace supports lazy file loaders and still renders edit/preview links via sourcePath', () => {
  const html = renderToStaticMarkup(
    createElement(
      DemoWorkspace,
      {
        files: { '/src/button/__demos__/Basic.en-US.tsx': async () => 'export default () => null' },
        copyFiles: { '/src/button/__demos__/Basic.en-US.tsx': async () => 'import { Button } from "x";\nexport default () => null' },
        loadModules: async () => ({}),
        wrapDemo: (demo) => demo,
      },
      createElement(DemoSource, {
        sourcePath: '/src/button/__demos__/Basic.en-US.tsx',
        loadSource: async () => 'export default () => null',
        locale: 'en-US',
        collapsible: true,
      }),
    ),
  )
  assert.match(html, /Edit online/)
  assert.match(html, /Basic\.en-US\.tsx/)
  assert.match(html, /aria-expanded="false"/)
})

test('shared docs CSS uses explicit ds-md-* classes instead of bare tag selectors', async () => {
  const css = await readFile(new URL('../src/core/style.css', import.meta.url), 'utf8')
  for (const selector of ['.ds-md-heading', '.ds-md-h1', '.ds-md-h2', '.ds-md-h3', '.ds-md-h4', '.ds-md-table', '.ds-md-code', '.ds-md-pre', '.ds-md-link']) {
    assert.ok(css.includes(selector), `missing ${selector}`)
  }
  assert.doesNotMatch(css, /\.ds-md-doc\s+h[1-6]\b/)
  assert.doesNotMatch(css, /\.ds-md-doc\s+:not\(pre\)\s*>\s*code\b/)
})
