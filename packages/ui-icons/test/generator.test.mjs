import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { API } from 'typescript/sync'
import { generateIconSource, generateReactIcons } from '../src/index.mjs'
test('generates React source from a static SVG and rejects executable markup', () => {
 const source=generateIconSource({name:'IconCheck',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 2"/></svg>'})
 const file = '/icon.tsx'
 const snapshot = new API().createSnapshot({
   fileSystem: { kind: 'full', files: { [file]: source } },
   createPrograms: [{ rootFiles: [file], compilerOptions: { noLib: true, noResolve: true, types: [] } }],
 })
 try {
   assert.deepEqual(snapshot.operation.createdPrograms[0].getSyntacticDiagnostics(), [])
 } finally {
   snapshot.dispose()
 }
  assert.match(source,/from 'react'/)
 assert.match(source,/"fill":"none"/)
 assert.match(source,/strokeWidth/)
 assert.throws(()=>generateIconSource({name:'IconCheck',svg:'<svg viewBox="0 0 1 1"><path onclick="alert(1)"/></svg>'}),/static/)
})

test('generates batch React icon modules, spin CSS, and checks staleness', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ui-icons-react-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const svgRoot = join(root, 'svg')
  const sourceRoot = join(root, 'pkg/src')
  mkdirSync(svgRoot, { recursive: true })
  writeFileSync(join(svgRoot, 'check-circle.svg'), '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg>')

  const result = await generateReactIcons({ svgRoot, sourceRoot, classPrefix: 'c-svg-icon' })
  assert.deepEqual(result, { iconCount: 1, fileCount: 4 })
  assert.match(readFileSync(join(sourceRoot, 'index.ts'), 'utf8'), /IconCheckCircle/)
  assert.match(readFileSync(join(root, 'pkg/style.css'), 'utf8'), /c-svg-icon--spin/)
  await generateReactIcons({ svgRoot, sourceRoot, classPrefix: 'c-svg-icon', check: true })

  writeFileSync(join(sourceRoot, 'icon-check-circle.tsx'), '// stale\n')
  await assert.rejects(
    () => generateReactIcons({ svgRoot, sourceRoot, classPrefix: 'c-svg-icon', check: true }),
    /stale/,
  )
})
