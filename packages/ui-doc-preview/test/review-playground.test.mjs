import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ReviewPanel,
  ReviewSlot,
  ReviewSuite,
  createPlaygroundProject,
  defineReviewConfig,
  reviewTopics,
  summarizeReviewEvent,
} from '../dist/index.js'

test('builds review config topics and serializes bounded review events', () => {
  const config = defineReviewConfig({
    fields: [
      { name: 'disabled', description: 'disabled', type: 'boolean', defaultValue: 'false', kind: 'boolean' },
      { name: 'size', description: 'size', type: 'sm | md', defaultValue: 'md', kind: 'enum', options: ['sm', 'md'] },
      { name: 'status', description: 'status', type: 'info', defaultValue: 'info', kind: 'string' },
      { name: 'value', description: 'value', type: 'string', defaultValue: '""', kind: 'string' },
    ],
    methodNames: ['focus'],
    slotNames: ['extra'],
  })
  const groups = reviewTopics(config.fields)
  assert.ok(groups.length >= 2)
  const cyclic = { name: 'event' }
  Object.assign(cyclic, { self: cyclic })
  assert.match(summarizeReviewEvent([cyclic, { $$typeof: Symbol.for('react.element'), type: 'button' }]), /Circular/)

  const html = renderToStaticMarkup(createElement(ReviewSuite, {
    cases: [{
      name: 'basic',
      label: 'Basic',
      component: () => createElement(ReviewPanel, { config }, ({ props }) =>
        createElement('div', null, JSON.stringify(props), createElement(ReviewSlot, { name: 'extra', context: { label: 'SlotA', onPing: () => 'ok' } })),
      ),
    }],
  }))
  assert.match(html, /API Review/)
  assert.match(html, /SlotA/)
  assert.match(html, /focus/)
})

test('generates standalone React Vite playground project with optional Resolver setup', () => {
  const { files, entry } = createPlaygroundProject(
    [{ projectPath: 'src/Demo.tsx', sourceCode: 'export default function Demo() { return <CButton>OK</CButton>; }' }],
    {
      name: '@cedar-design/ui-react',
      version: '0.1.0-alpha.0',
      resolverPackage: '@cedar-design/resolver-react',
      resolverName: 'CedarResolver',
      resolverVersion: '0.1.0-alpha.0',
      demoDependencies: { dayjs: '^1.11.0' },
    },
    false,
  )
  assert.equal(entry, 'src/Demo.tsx')
  assert.match(files['main.tsx'], /@cedar-design\/ui-react\/style\.css/)
  assert.match(files['main.tsx'], /@cedar-design\/icons-react\/style\.css/)
  assert.match(files['vite.config.ts'], /CedarResolver/)
  const pkg = JSON.parse(files['package.json'])
  assert.equal(pkg.dependencies['@cedar-design/resolver-react'], '0.1.0-alpha.0')
  assert.equal(pkg.dependencies.dayjs, undefined)
})
