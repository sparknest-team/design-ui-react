import assert from 'node:assert/strict'
import test from 'node:test'
import { evaluateManifests } from './publish-metadata-check.mjs'

test('requires matching repository directory and public publishConfig on non-private packages', () => {
  const ok = evaluateManifests({
    expectedRepo: 'sparknest-team/design-ui-react',
    entries: [
      { dir: 'packages/docs-mcp', manifest: { name: '@sparknest/docs-mcp-react', private: true } },
      {
        dir: 'packages/ui-build',
        manifest: {
          name: '@sparknest/ui-build-react',
          publishConfig: { access: 'public' },
          repository: { type: 'git', url: 'git+https://github.com/sparknest-team/design-ui-react.git', directory: 'packages/ui-build' },
        },
      },
    ],
  })
  assert.deepEqual(ok, { problems: [], checked: 1, skipped: 1 })

  const bad = evaluateManifests({
    expectedRepo: 'sparknest-team/design-ui-react',
    entries: [
      { dir: 'packages/ui-icons', manifest: { name: '@sparknest/ui-icons-react', repository: { url: 'git@github.com:other/repo.git', directory: 'wrong' } } },
    ],
  })
  assert.equal(bad.problems.length, 3)
})
