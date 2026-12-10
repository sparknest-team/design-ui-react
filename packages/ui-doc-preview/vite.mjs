import { globSync, readFileSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import { transform } from 'sucrase'

const registryId = 'virtual:demo-source-modules'

function importTransform(autoImportPlugin) {
  const hook = [autoImportPlugin].flat().find(plugin => plugin.transform)?.transform
  const inject = typeof hook === 'function' ? hook : hook?.handler
  if (!inject) throw new TypeError('The example auto-import plugin needs a transform hook')
  return inject
}

/** Use the site's import resolver while preserving the example's authored TSX. */
export function createStandaloneDemoSource(autoImportPlugin) {
  // Resolver discovery can cache imports in the order other examples were read.
  const factory = typeof autoImportPlugin === 'function' ? autoImportPlugin : undefined
  const sharedTransform = factory ? undefined : importTransform(autoImportPlugin)
  return async (source, filename) => {
    const inject = sharedTransform ?? importTransform(factory())
    const { code } = transform(source, {
      transforms: ['typescript', 'jsx'], jsxRuntime: 'automatic', production: true, filePath: filename,
    })
    const result = await inject(code, filename)
    if (!result) return source
    const resolved = typeof result === 'string' ? result : result.code
    if (!resolved.endsWith(code)) {
      throw new Error('Example auto-imports must be prepended: ' + filename)
    }
    const imports = resolved.slice(0, resolved.length - code.length)
    return [...new Set(imports.split('\n'))].join('\n') + source
  }
}

/** Serve the standalone version for raw TSX requests made by the documentation site. */
export function standaloneDemoSources(readStandaloneSource, { query = '?raw' } = {}) {
  let root
  return {
    name: 'standalone-demo-sources',
    enforce: 'pre',
    configResolved(config) { root = config.root },
    async load(id) {
      if (!id.endsWith('.tsx' + query)) return
      const filename = id.slice(0, -query.length)
      const [directory] = relative(root, filename).split(sep, 1)
      if (directory !== 'src' && directory !== 'docs') return
      this.addWatchFile(filename)
      const source = await readStandaloneSource(readFileSync(filename, 'utf8'), filename)
      return 'export default ' + JSON.stringify(source)
    },
  }
}

// Sucrase lowers both static imports and literal dynamic imports to require calls.
function collectModules(node, imports, register) {
  if (!node || typeof node !== 'object') return
  if (node.type === 'Identifier') register(node.name)
  if (node.type === 'CallExpression' && node.callee?.name === 'require') {
    const name = node.arguments[0]?.value
    if (typeof name === 'string') imports.add(name)
  }
  for (const child of Object.values(node)) collectModules(child, imports, register)
}

/** Expose the site's resolved library identifiers and example imports to its local TSX editor. */
export function demoSourceModules(resolveComponent, { identifiers = [] } = {}) {
  let root
  return {
    name: 'demo-source-modules',
    configResolved(config) { root = config.root },
    resolveId(id) { if (id === registryId) return '\0' + id },
    load(id) {
      if (id !== '\0' + registryId) return
      const imports = new Set(['react', 'react/jsx-runtime', 'react-dom'])
      const bindings = new Map()
      function register(identifier) {
        if (bindings.has(identifier)) return
        const component = resolveComponent?.(identifier)
        if (!component) return
        bindings.set(identifier, component)
        imports.add(component.from)
        for (const style of component.sideEffects ?? []) imports.add(style)
      }
      for (const identifier of identifiers) register(identifier)
      for (const file of globSync('{src,docs}/**/*.{en-US,zh-CN}.tsx', { cwd: root })) {
        const path = resolve(root, file)
        this.addWatchFile(path)
        const source = readFileSync(path, 'utf8')
        const { code } = transform(source, { transforms: ['typescript', 'jsx', 'imports'], jsxRuntime: 'automatic', production: true })
        collectModules(this.parse(code), imports, register)
      }
      const lines = []
      const entries = []
      const namespaces = new Map()
      for (const [i, name] of [...imports].sort().entries()) {
        const specifier = JSON.stringify(name)
        if (/\/style(?:\.css)?$/.test(name)) {
          lines.push('import ' + specifier)
          entries.push(specifier + ': {}')
        } else {
          namespaces.set(name, 'm' + i)
          lines.push('import * as m' + i + ' from ' + specifier)
          entries.push(specifier + ': m' + i)
        }
      }
      const globals = [...bindings].map(([id, { from, name }]) =>
        JSON.stringify(id) + ': ' + namespaces.get(from) + '[' + JSON.stringify(name) + ']')
      entries.push('"virtual:demo-globals": {' + globals.join(',') + '}')
      return lines.join('\n') + '\nexport default {' + entries.join(',\n') + '}'
    },
  }
}
