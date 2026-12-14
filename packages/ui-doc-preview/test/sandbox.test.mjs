import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildImportMap,
  buildPlaygroundShareUrl,
  buildReactSandboxHtml,
  buildTypeScriptModuleUrls,
  clearPackageVersionCache,
  clearPlaygroundNetworkCache,
  decodePlaygroundState,
  DEFAULT_CN_ENDPOINTS,
  detectPlaygroundNetwork,
  encodePlaygroundState,
  extractBareSpecifiers,
  fetchNpmPackageVersions,
  filterPackageVersions,
  isLocalPlaygroundOrigin,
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
import { Button as MpButton } from "@maple-design/ui-react/button";
import "@maple-design/ui-react/button/style";
import { Button } from "@maple-design/ui-react";`
  assert.deepEqual(extractBareSpecifiers(code), [
    'react',
    'dayjs',
    '@maple-design/ui-react/button',
    '@maple-design/ui-react/button/style',
    '@maple-design/ui-react',
  ])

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
  assert.equal(
    map.imports['@maple-design/ui-react/button'],
    'https://esm.sh/@maple-design/ui-react@0.1.0-alpha.0/button?deps=react@18.3.1,react-dom@18.3.1',
  )
  assert.match(map.imports['@maple-design/ui-react/button/style'], /^data:text\/javascript,/)
  // All trailing-slash prefix keys must strictly end with '/' per WHATWG Import Maps spec
  for (const [k, v] of Object.entries(map.imports)) {
    if (k.endsWith('/')) assert.equal(v.endsWith('/'), true, `prefix key ${k} must map to trailing-slash URL, got ${v}`)
  }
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
  assert.match(html, /onerror=/)
})

test('prefers global endpoints when reachable and falls back to CN mirrors per channel', async () => {
  clearPlaygroundNetworkCache()
  const probedUrls = []
  const globalResult = await detectPlaygroundNetwork({
    mode: 'auto',
    probe: async (url) => {
      probedUrls.push(url)
      return true
    },
  })
  assert.equal(probedUrls.includes('https://registry.npmjs.org/ms/latest'), true)
  assert.equal(probedUrls.includes('https://registry.npmjs.org/-/ping'), false)
  assert.equal(globalResult.region, 'global')
  assert.equal(globalResult.registryBase, 'https://registry.npmjs.org')
  assert.equal(globalResult.cdnBase, 'https://cdn.jsdelivr.net/npm')
  assert.equal(globalResult.esmBase, 'https://esm.sh')
  assert.equal(globalResult.esmStrategy, 'esm-sh')

  const cnResult = await detectPlaygroundNetwork({
    mode: 'auto',
    probe: async (url) => url.includes('fastly.jsdelivr.net'),
  })
  assert.equal(cnResult.region, 'cn')
  assert.equal(cnResult.registryBase, 'https://registry.npmmirror.com')
  assert.equal(cnResult.cdnBase, 'https://fastly.jsdelivr.net/npm')
  assert.equal(cnResult.esmStrategy, 'cdn-esm')
  assert.deepEqual(cnResult.channels, { registry: 'cn', cdn: 'cn', esm: 'cn' })

  const cnMap = buildImportMap(
    {
      framework: 'react',
      packageName: '@maple-design/ui-react',
      currentVersion: '0.1.0-alpha.0',
      iconsPackage: '@maple-design/icons-react',
      iconsVersion: '0.1.0-alpha.0',
      frameworkVersion: '19.2.0',
    },
    { uiVersion: '0.1.0-alpha.0', frameworkVersion: '18.3.1' },
    'import dayjs from "dayjs";',
    {},
    DEFAULT_CN_ENDPOINTS,
  )
  assert.equal(cnMap.imports.react, 'https://fastly.jsdelivr.net/npm/react@18.3.1/+esm')
  assert.equal(cnMap.imports['@maple-design/ui-react'], 'https://fastly.jsdelivr.net/npm/@maple-design/ui-react@0.1.0-alpha.0/+esm')
  assert.equal(cnMap.imports.dayjs, 'https://fastly.jsdelivr.net/npm/dayjs/+esm')
  assert.equal(
    buildTypeScriptModuleUrls('5.8.3', DEFAULT_CN_ENDPOINTS)[0],
    'https://fastly.jsdelivr.net/npm/typescript@5.8.3/+esm',
  )
})

test('falls back to npmmirror when primary npm registry fails', async () => {
  clearPackageVersionCache()
  const origFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (input) => {
    const url = String(input)
    calls.push(url)
    if (url.startsWith('https://registry.npmjs.org')) {
      throw new Error('network timeout')
    }
    return new Response(JSON.stringify({ versions: { '19.1.0': {}, '18.3.1': {}, '17.0.2': {} } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  try {
    const versions = await fetchNpmPackageVersions('react', {
      minMajor: 18,
      fallback: ['19.0.0'],
    })
    assert.deepEqual(versions, ['19.1.0', '18.3.1'])
    assert.match(calls[0], /registry\.npmjs\.org\/react/)
    assert.match(calls[1], /registry\.npmmirror\.com\/react/)
  } finally {
    globalThis.fetch = origFetch
    clearPackageVersionCache()
  }
})

test('distinguishes local development origins from deployed production hostnames', () => {
  assert.equal(isLocalPlaygroundOrigin('localhost'), true)
  assert.equal(isLocalPlaygroundOrigin('127.0.0.1'), true)
  assert.equal(isLocalPlaygroundOrigin('[::1]'), true)
  assert.equal(isLocalPlaygroundOrigin('cedar.local'), true)
  assert.equal(isLocalPlaygroundOrigin('www.cedar.show'), false)
  assert.equal(isLocalPlaygroundOrigin('maple.show'), false)
})
