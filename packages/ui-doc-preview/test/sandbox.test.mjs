import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildImportMap,
  buildPlaygroundShareUrl,
  buildReactSandboxHtml,
  decodePlaygroundState,
  encodePlaygroundState,
  extractBareSpecifiers,
  filterPackageVersions,
  PLAYGROUND_HASH_PREFIX,
} from '../dist/index.js'

test('encodes and decodes React playground state with versions in URL hash', () => {
  const state = {
    code: 'import { Button } from "@cedar-design/ui-react";\nexport default () => <Button>复现 ✓</Button>;',
    uiVersion: '0.1.0-alpha.0',
    frameworkVersion: '18.3.1',
    tsVersion: '5.7.3',
    theme: 'dark',
    dir: 'rtl',
    locale: 'zh-CN',
  }
  const encoded = encodePlaygroundState(state)
  assert.deepEqual(decodePlaygroundState('#' + PLAYGROUND_HASH_PREFIX + encoded), state)
  assert.equal(decodePlaygroundState('#unrelated'), undefined)

  const shareUrl = buildPlaygroundShareUrl('https://docs.example/zh-CN/components/button/', state, '/src/button/__demos__/Basic.zh-CN.tsx')
  const url = new URL(shareUrl)
  assert.equal(url.searchParams.get('mode'), 'edit')
  assert.equal(url.searchParams.get('demo'), '/src/button/__demos__/Basic.zh-CN.tsx')
  assert.deepEqual(decodePlaygroundState(url.hash), state)
})

test('filters npm versions for React 18+ and prerelease UI libraries', () => {
  assert.deepEqual(
    filterPackageVersions(['17.0.2', '19.1.0', '18.3.1', '19.0.0-rc.1', '18.2.0'], { minMajor: 18 }),
    ['19.1.0', '18.3.1', '18.2.0'],
  )
  assert.deepEqual(
    filterPackageVersions(['0.1.0-alpha.0', '0.1.0-alpha.1']),
    ['0.1.0-alpha.1', '0.1.0-alpha.0'],
  )
})

test('builds pinned React importmap with single-instance deps and isolated srcdoc html', () => {
  const code = `import { useState } from "react";
import dayjs from "dayjs";
import { Button } from "@maple-design/ui-react";`
  assert.deepEqual(extractBareSpecifiers(code), ['react', 'dayjs', '@maple-design/ui-react'])

  const config = {
    framework: 'react',
    packageName: '@maple-design/ui-react',
    currentVersion: '0.1.0-alpha.0',
    iconsPackage: '@maple-design/icons-react',
    iconsVersion: '0.1.0-alpha.0',
    frameworkVersion: '19.2.0',
  }
  const map = buildImportMap(config, { uiVersion: '0.1.0-alpha.0', frameworkVersion: '18.3.1' }, code)
  assert.equal(map.imports.react, 'https://esm.sh/react@18.3.1')
  assert.equal(map.imports['react-dom/client'], 'https://esm.sh/react-dom@18.3.1/client')
  assert.equal(
    map.imports['@maple-design/ui-react'],
    'https://esm.sh/@maple-design/ui-react@0.1.0-alpha.0?deps=react@18.3.1,react-dom@18.3.1',
  )
  assert.equal(map.imports.dayjs, 'https://esm.sh/dayjs')

  const html = buildReactSandboxHtml({
    config,
    state: {
      code,
      uiVersion: '0.1.0-alpha.0',
      frameworkVersion: '18.3.1',
      tsVersion: '5.6.3',
      theme: 'dark',
      dir: 'ltr',
      locale: 'en-US',
    },
    compiledCode: 'export default function Demo() { return null; }',
  })
  assert.match(html, /maple-theme="dark"/)
  assert.match(html, /<script type="importmap">/)
  assert.match(html, /https:\/\/esm\.sh\/react@18\.3\.1/)
  assert.match(html, /LocaleProvider/)
})
