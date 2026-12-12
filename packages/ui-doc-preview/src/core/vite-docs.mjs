import { existsSync, globSync, readFileSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import { transform } from 'sucrase'

const registryId = 'virtual:demo-source-modules'

function importTransform(autoImportPlugin) {
  const hook = [autoImportPlugin].flat().find((plugin) => plugin?.transform)?.transform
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
      transforms: ['typescript', 'jsx'],
      jsxRuntime: 'automatic',
      production: true,
      filePath: filename,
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
    configResolved(config) {
      root = config.root
    },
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
    configResolved(config) {
      root = config.root
    },
    resolveId(id) {
      if (id === registryId) return '\0' + id
    },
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
        const { code } = transform(source, {
          transforms: ['typescript', 'jsx', 'imports'],
          jsxRuntime: 'automatic',
          production: true,
        })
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
      const globals = [...bindings].map(
        ([id, { from, name }]) => JSON.stringify(id) + ': ' + namespaces.get(from) + '[' + JSON.stringify(name) + ']',
      )
      entries.push('"virtual:demo-globals": {' + globals.join(',') + '}')
      return lines.join('\n') + '\nexport default {' + entries.join(',\n') + '}'
    },
  }
}

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function formatRouteTitle(segment) {
  return String(segment ?? '')
    .split(/[-/]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function readOptionalDocSummary(examplesRoot, component, language) {
  const candidates = [
    resolve(examplesRoot, component, `EXAMPLES.${language}.md`),
    resolve(examplesRoot, component, `docs/examples.${language}.md`),
    resolve(examplesRoot, component, `API.${language}.md`),
    resolve(examplesRoot, component, language === 'en-US' ? 'README.en-US.md' : 'README.md'),
  ]
  const headings = []
  let description = ''
  for (const file of candidates) {
    if (!existsSync(file)) continue
    const raw = readFileSync(file, 'utf8')
    if (!description) {
      const plain = raw
        .replace(/^---[\s\S]*?---\n?/, '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/^#+\s+.+$/gm, ' ')
        .replace(/[#*_`>|[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (plain) description = plain.slice(0, 160)
    }
    for (const match of raw.matchAll(/^##\s+(.+)$/gm)) {
      const heading = match[1].replace(/\s+\{#[^}]+\}$/, '').trim()
      if (heading && !headings.includes(heading)) headings.push(heading)
      if (headings.length >= 8) break
    }
  }
  return { description, headings }
}

/** Build static SEO metadata and semantic pre-rendered body HTML for a localized React docs route. */
export function renderStaticPageHtml(route, { siteTitle = '' } = {}) {
  const pageTitle = typeof route.title === 'string' && route.title.trim() ? route.title.trim() : formatRouteTitle(route.component || route.guide || route.path)
  const title =
    pageTitle && siteTitle && pageTitle !== siteTitle
      ? `${pageTitle} | ${siteTitle}`
      : pageTitle || siteTitle || ''
  const description = (route.description || `${pageTitle}${siteTitle ? ` — ${siteTitle}` : ''}`).replace(/\s+/g, ' ').trim()
  const headingList = Array.isArray(route.headings) && route.headings.length
    ? `<ul>${route.headings.map((h) => `<li>${escapeHtmlAttr(h)}</li>`).join('')}</ul>`
    : ''
  const body = `<main id="main-content" class="ds-main ds-ssr-content"><article class="ds-md-doc"><h1 class="ds-md-heading ds-md-h1">${escapeHtmlAttr(pageTitle)}</h1>${description ? `<p>${escapeHtmlAttr(description)}</p>` : ''}${headingList}</article></main>`
  return { title, description, body }
}

/** Emit static HTML entry copies for localized documentation routes, with optional SSG pre-rendering. */
export function emitLocalizedRouteHtml(
  ctx,
  entryHtml,
  routes,
  { base = './', localize, prerender = false, siteTitle = '', mountId = 'root' } = {},
) {
  const mountPattern = new RegExp(`(<div\\b[^>]*\\bid=["']${mountId}["'][^>]*>)\\s*(</div>)`, 'i')
  for (const route of routes) {
    const normalized = route.path.replace(/^\/+|\/+$/g, '')
    if (!normalized) continue
    const fileName = normalized.endsWith('.html') ? normalized : `${normalized}/index.html`
    const lang = route.lang || 'zh-CN'
    let html = entryHtml.replace(/<html\b[^>]*>/i, (tag) =>
      /\blang=/.test(tag)
        ? tag.replace(/\blang=["'][^"']*["']/i, `lang="${lang}"`)
        : tag.replace(/>$/, ` lang="${lang}">`),
    )
    if (base === './') {
      const depth = fileName.includes('/') ? fileName.split('/').length - 1 : 0
      const prefix = depth ? '../'.repeat(depth) : './'
      html = html.replace(/((?:src|href)=["'])\.\//g, `$1${prefix}`)
    }
    if (prerender) {
      const rendered =
        typeof prerender === 'function' ? prerender(route) : renderStaticPageHtml(route, { siteTitle })
      const meta = typeof rendered === 'string' ? { body: rendered } : (rendered ?? {})
      if (meta.title) {
        const titleTag = `<title>${escapeHtmlAttr(meta.title)}</title>`
        html = /<title>[\s\S]*?<\/title>/i.test(html)
          ? html.replace(/<title>[\s\S]*?<\/title>/i, () => titleTag)
          : html.replace(/<\/head>/i, () => `  ${titleTag}\n</head>`)
      }
      if (meta.description) {
        const descTag = `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
        html = /<meta\s+name=["']description["'][^>]*>/i.test(html)
          ? html.replace(/<meta\s+name=["']description["'][^>]*>/i, () => descTag)
          : html.replace(/<\/head>/i, () => `  ${descTag}\n</head>`)
      }
      if (meta.body) {
        html = html.replace(mountPattern, (_match, open, close) => `${open}${meta.body}${close}`)
      }
    }
    if (localize) html = localize(html, route)
    ctx.emitFile({ type: 'asset', fileName, source: html })
  }
}

/** Emit static localized HTML pages for React documentation sites and verify localized component examples. */
export function localizedDocsPages({
  languages,
  componentPaths,
  guidePaths = [],
  examplesDir = 'src',
  examplesPattern = (language) => `*/__demos__/*.${language}.tsx`,
  strictExamples = true,
  siteTitle = '',
  prerender = true,
  mountId = 'root',
}) {
  let root = process.cwd()
  let base = './'
  return {
    name: 'documentation-localized-pages',
    configResolved(config) {
      root = config.root
      base = config.base || './'
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const entry = bundle['index.html']
        if (entry?.type !== 'asset' || typeof entry.source !== 'string') {
          throw new Error('The documentation build is missing index.html')
        }
        const examplesRoot = resolve(root, examplesDir)
        const routes = []
        for (const language of languages) {
          if (strictExamples) {
            const pattern = typeof examplesPattern === 'function'
              ? examplesPattern(language)
              : examplesPattern.replaceAll('{lang}', language)
            const examples = new Set(
              globSync(pattern, { cwd: examplesRoot }).map((filePath) => filePath.split(/[\\/]/, 1)[0]),
            )
            for (const component of componentPaths) {
              if (!examples.has(component)) {
                throw new Error(`Missing ${language} documentation examples for ${component}`)
              }
            }
          }
          for (const component of componentPaths) {
            const summary = readOptionalDocSummary(examplesRoot, component, language)
            routes.push({
              path: `${language}/components/${component}`,
              lang: language,
              component,
              title: formatRouteTitle(component),
              description: summary.description,
              headings: summary.headings,
            })
          }
          for (const guide of guidePaths) {
            routes.push({
              path: `${language}/${guide}`,
              lang: language,
              guide,
              title: formatRouteTitle(guide.split('/').at(-1)),
            })
          }
        }
        emitLocalizedRouteHtml(this, entry.source, routes, { base, prerender, siteTitle, mountId })
      },
    },
  }
}
