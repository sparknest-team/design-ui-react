import assert from 'node:assert/strict'
import test from 'node:test'
import { libraryEntries } from '../src/index.mjs'
test('emits independent root and component entries and rejects escaping directories', () => {
 assert.deepEqual(libraryEntries(['button', 'input']), {index:'src/index.ts', 'button/index':'src/button/index.ts', 'input/index':'src/input/index.ts'})
 assert.throws(() => libraryEntries(['../vue']), /directory/)
})
