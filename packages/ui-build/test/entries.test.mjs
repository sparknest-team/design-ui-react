import assert from 'node:assert/strict'
import test from 'node:test'
import { libraryEntries } from '../src/index.mjs'
test('emits independent root and component entries and rejects escaping directories', () => {
 assert.deepEqual(libraryEntries(['button', 'input']), {index:'src/index.ts', 'button/index':'src/button/index.ts', 'input/index':'src/input/index.ts'})
 assert.throws(() => libraryEntries(['../vue']), /directory/)
})

test('creates nested public entries from relative directory segments', () => {
  assert.equal(libraryEntries(['themes/firefly-light'])['themes/firefly-light/index'], 'src/themes/firefly-light/index.ts')
  for (const path of ['/themes', 'themes/../dark', 'themes//dark', 'themes/']) {
    assert.throws(() => libraryEntries([path]), /directory/)
  }
})
