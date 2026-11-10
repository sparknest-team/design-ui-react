import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DemoPreview } from '../dist/index.js'
test('SSR preview renders content and escapes supplied source', () => {
 const html=renderToStaticMarkup(createElement(DemoPreview,{title:'Button',source:'<Button />'},createElement('button',null,'Submit')))
 assert.match(html,/<button>Submit<\/button>/)
 assert.match(html,/&lt;Button \/&gt;/)
 assert.match(html,/<details/)
})
