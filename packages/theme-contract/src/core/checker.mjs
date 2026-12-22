import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'

const sourceExtensions = new Set(['.less', '.css', '.scss', '.ts', '.tsx', '.md'])
const ignoredDirectories = new Set(['node_modules', 'dist', 'coverage'])

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return ignoredDirectories.has(entry.name) ? [] : walk(path)
    return sourceExtensions.has(extname(entry.name)) ? [path] : []
  })
}

function tokenDefinitions(source, prefix) {
  const pattern = new RegExp(`(--${prefix}-[a-z0-9-]+)\\s*:`, 'g')
  return new Set([...source.matchAll(pattern)].map((match) => match[1]))
}

export function collectSystemTokens({ source, prefix }) {
  const file = resolve(source, 'style/theme/system.less')
  const text = readFileSync(file, 'utf8')
  return [...tokenDefinitions(text, prefix)]
    .filter((name) => name.startsWith(`--${prefix}-sys-`))
    .map((name) => name.slice(`--${prefix}-sys-`.length))
    .sort()
}

export function findUnresolvedSystemRefs({ source, prefix, systemTokens = collectSystemTokens({ source, prefix }) }) {
  const allowed = new Set(systemTokens.map((token) => `--${prefix}-sys-${token}`))
  const pattern = new RegExp(`var\\(\\s*(--${prefix}-sys-[a-z0-9-]+)`, 'g')
  const unresolved = []
  for (const file of walk(source)) {
    for (const match of readFileSync(file, 'utf8').matchAll(pattern)) {
      if (!allowed.has(match[1])) unresolved.push(`${match[1]} in ${file}`)
    }
  }
  return unresolved
}

function extractThemeOverrideKeys(text, prefix) {
  const keys = [
    ...text.matchAll(new RegExp(`['"](--${prefix}-[a-z0-9-]+)['"]\\s*:`, 'g')),
  ].map((match) => match[1])
  for (const match of text.matchAll(/\bset\(\s*['"]([a-z0-9-]+)['"]\s*,/g)) {
    keys.push(`--${prefix}-${match[1]}`)
  }
  for (const block of text.matchAll(/\baliases\(\s*\[([\s\S]*?)\]\s*,/g)) {
    for (const match of block[1].matchAll(/['"]([a-z0-9-]+)['"]/g)) {
      keys.push(`--${prefix}-${match[1]}`)
    }
  }
  return keys
}

function privateOnlyComponentTokens({ source, prefix }) {
  const publicNames = new Set()
  for (const file of walk(source)) {
    if (/\/(?:_components|themes|__tests__|__demos__|example|docs)\//.test(file)) continue
    for (const name of tokenDefinitions(readFileSync(file, 'utf8'), prefix)) publicNames.add(name)
  }
  const privateOnly = new Set()
  const privRoot = resolve(source, '_components')
  let files = []
  try {
    files = walk(privRoot)
  } catch (error) {
    if (error?.code === 'ENOENT') return privateOnly
    throw error
  }
  for (const file of files) {
    for (const name of tokenDefinitions(readFileSync(file, 'utf8'), prefix)) {
      if (!publicNames.has(name)) privateOnly.add(name)
    }
  }
  return privateOnly
}

export function findInternalThemeOverrides({ source, prefix }) {
  const themesRoot = resolve(source, 'themes')
  const violations = []
  let files = []
  try {
    files = walk(themesRoot)
  } catch (error) {
    if (error?.code === 'ENOENT') return violations
    throw error
  }
  const privateOnly = privateOnlyComponentTokens({ source, prefix })
  for (const file of files) {
    if (/\/(?:__tests__|__demos__|example|docs)\//.test(file)) continue
    for (const key of extractThemeOverrideKeys(readFileSync(file, 'utf8'), prefix)) {
      if (key.startsWith(`--${prefix}-internal-`) || privateOnly.has(key)) {
        violations.push(`${key} in ${file}`)
      }
    }
  }
  return violations
}

export function findDeniedTokens({ source, prefix, denied = [] }) {
  if (!denied.length) return []
  const violations = []
  const ignored = /\/(?:docs|example|__demos__|__tests__)\//
  for (const file of walk(source)) {
    if (ignored.test(file)) continue
    const text = readFileSync(file, 'utf8')
    for (const token of denied) {
      const fullName = `--${prefix}-${token}`
      const pattern = new RegExp(`${fullName}(?![a-z0-9-])`)
      if (pattern.test(text)) violations.push(`${fullName} in ${file}`)
    }
  }
  return violations
}

export function auditThemeContract({ name, source, prefix, expectedSystemTokens, denied = [] }) {
  const systemTokens = collectSystemTokens({ source, prefix })
  if (expectedSystemTokens) {
    assert.deepEqual(systemTokens, expectedSystemTokens, `${name}: system tokens differ from contract`)
  }
  const unresolvedSystem = findUnresolvedSystemRefs({ source, prefix, systemTokens })
  assert.deepEqual(unresolvedSystem, [], `${name}: unresolved system token references`)

  const internalOverrides = findInternalThemeOverrides({ source, prefix })
  assert.deepEqual(internalOverrides, [], `${name}: themes must not override internal tokens`)

  const legacyTokens = findDeniedTokens({ source, prefix, denied })
  assert.deepEqual(legacyTokens, [], `${name}: legacy tokens are forbidden`)

  return { systemCount: systemTokens.length }
}
