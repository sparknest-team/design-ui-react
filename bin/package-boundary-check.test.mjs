import assert from 'node:assert/strict'
import test from 'node:test'
import { validatePackageName, validateDependency } from './package-boundary-check.mjs'
test('private and public package names identify the framework',()=>{
 validatePackageName('@cedar-design/ui-react','fixture')
 assert.throws(()=>validatePackageName('@cedar-design/ui','fixture'),/must identify/)
})
test('rejects own-scope cross-framework dependencies',()=>{
 assert.throws(()=>validateDependency('@cedar-design/ui-vue','fixture'),/internal dependency/)
 assert.throws(()=>validateDependency('@sparknest/ui-build','fixture'),/internal dependency/)
})
test('rejects the opposite framework even when listed as a development dependency',()=>{
 assert.throws(()=>validateDependency('vue','fixture'),/cross-framework/)
 validateDependency('react','fixture')
 validateDependency('@sparknest/ui-build-react','fixture')
})
