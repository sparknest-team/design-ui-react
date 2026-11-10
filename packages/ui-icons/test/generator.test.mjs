import assert from 'node:assert/strict'
import test from 'node:test'
import ts from 'typescript'
import { generateIconSource } from '../src/index.mjs'
test('generates React source from a static SVG and rejects executable markup', () => {
 const source=generateIconSource({name:'IconCheck',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 2"/></svg>'})
 const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext},reportDiagnostics:true})
 assert.equal(output.diagnostics.length,0)
 assert.match(source,/from 'react'/)
 assert.match(source,/\"fill\":\"none\"/)
 assert.match(source,/strokeWidth/)
 assert.throws(()=>generateIconSource({name:'IconCheck',svg:'<svg viewBox="0 0 1 1"><path onclick="alert(1)"/></svg>'}),/static/)
})
