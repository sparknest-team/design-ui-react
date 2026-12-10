import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'

export async function verifyPackedIcons({ consumerDir, packageName, expectedCount = 377 }) {
  const require = createRequire(path.join(consumerDir, 'consumer.cjs'))
  const react = require('react')
  const { renderToStaticMarkup } = require('react-dom/server')
  const esm = await import(packageName)
  const cjs = require(packageName)

  assert.deepEqual(cjs.iconNames, esm.iconNames)
  assert.equal(new Set(esm.iconNames).size, esm.iconNames.length)
  assert.equal(esm.iconNames.length, expectedCount)
  assert.ok(require.resolve(`${packageName}/style.css`))

  for (const icon of esm.iconNames) {
    const symbol = 'Icon' + icon.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')
    const subpath = `${packageName}/icon-${icon}`
    assert.equal((await import(subpath))[symbol], esm[symbol])
    assert.equal(require(subpath)[symbol], cjs[symbol])
    const props = { title: icon, size: '32', spin: true, rotate: 90 }
    const markup = renderToStaticMarkup(react.createElement(esm[symbol], props))
    assert.equal(renderToStaticMarkup(react.createElement(cjs[symbol], props)), markup)
    assert.ok(markup.includes(`<title>${icon}</title>`), icon)
    assert.ok(markup.includes('font-size:32px') && markup.includes('rotate(90deg)'), icon)
    assert.ok(markup.includes('aria-hidden="false"') && /<(?:path|rect|circle|ellipse)\b/.test(markup), icon)
  }

  return { count: esm.iconNames.length }
}
