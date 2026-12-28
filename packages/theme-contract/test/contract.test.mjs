import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { toCssVariables, themeStylesheet } from '../src/index.mjs'
import { auditThemeContract } from '../src/checker.mjs'

test('brands own their independent token values and prefixes', () => {
  assert.deepEqual(toCssVariables({ prefix: 'c', tokens: { 'sys-color-action-primary': '#1664ff' } }), { '--c-sys-color-action-primary': '#1664ff' })
  assert.match(themeStylesheet({ prefix: 'mp', tokens: { 'sys-color-action-primary': 'red' } }, '[data-theme="dark"]'), /--mp-sys-color-action-primary: red/)
  assert.throws(() => toCssVariables({ prefix: 'mp', tokens: { color: 'red; } body {' } }), /Invalid/)
})

test('audits system tokens, unresolved references, internal overrides, and denied legacy tokens', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'theme-contract-react-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'style/theme'), { recursive: true })
  mkdirSync(join(root, 'button/style'), { recursive: true })
  mkdirSync(join(root, 'themes/dark'), { recursive: true })

  writeFileSync(join(root, 'style/theme/system.less'), ':root {\n  --c-sys-color-surface-default: #fff;\n}\n')
  writeFileSync(join(root, 'button/style/index.less'), '.c-btn { background: var(--c-sys-color-surface-default); }\n')
  writeFileSync(join(root, 'themes/dark/index.ts'), "export default { '--c-sys-color-action-primary': '#000' };\n")

  const ok = auditThemeContract({
    name: 'Cedar React fixture',
    source: root,
    prefix: 'c',
    expectedSystemTokens: ['color-surface-default'],
    denied: ['old-token'],
  })
  assert.deepEqual(ok, { systemCount: 1 })

  writeFileSync(join(root, 'button/style/index.less'), '.c-btn { background: var(--c-sys-color-missing); }\n')
  assert.throws(() => auditThemeContract({ name: 'Bad ref', source: root, prefix: 'c' }), /unresolved system/)

  writeFileSync(join(root, 'button/style/index.less'), '.c-btn { background: var(--c-sys-color-surface-default); }\n')
  writeFileSync(join(root, 'themes/dark/index.ts'), "export default { '--c-internal-secret': '#000' };\n")
  assert.throws(() => auditThemeContract({ name: 'Internal override', source: root, prefix: 'c' }), /internal tokens/)

  mkdirSync(join(root, '_components/field-presentation'), { recursive: true })
  writeFileSync(join(root, '_components/field-presentation/token.less'), ':root {\n  --c-field-presentation-gap: 4px;\n}\n')
  writeFileSync(join(root, 'themes/dark/index.ts'), "const set = (k, v) => void [k, v]; set('field-presentation-gap', '8px');\n")
  assert.throws(() => auditThemeContract({ name: 'Private _components override', source: root, prefix: 'c' }), /internal tokens/)
})
