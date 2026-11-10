import assert from 'node:assert/strict'
import test from 'node:test'
import { toCssVariables, themeStylesheet } from '../src/index.mjs'
test('brands own their independent token values and prefixes', () => {
 assert.deepEqual(toCssVariables({prefix:'c',tokens:{'color-primary':'#1664ff'}}),{'--c-color-primary':'#1664ff'})
 assert.match(themeStylesheet({prefix:'mp',tokens:{'color-primary':'red'}},'[data-theme="dark"]'),/--mp-color-primary: red/)
 assert.throws(()=>toCssVariables({prefix:'mp',tokens:{color:'red; } body {'}}),/Invalid/)
})
