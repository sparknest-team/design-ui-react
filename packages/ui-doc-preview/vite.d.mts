type StandaloneSource = (source: string, filename: string) => Promise<string>
type TransformPlugin = { transform?: unknown }
type TransformPlugins = TransformPlugin | TransformPlugin[]

export interface LocalizedDocsRoute {
  path: string
  lang?: string
}

export interface LocalizedDocsPagesOptions {
  languages: readonly string[]
  componentPaths: readonly string[]
  guidePaths?: readonly string[]
  examplesDir?: string
  examplesPattern?: string | ((language: string) => string)
  strictExamples?: boolean
}

export declare function createStandaloneDemoSource(autoImportPlugin: TransformPlugins | (() => TransformPlugins)): StandaloneSource
export declare function standaloneDemoSources(readStandaloneSource: StandaloneSource, options?: { query?: string }): import('vite').Plugin
export declare function demoSourceModules(
  resolveComponent?: (name: string) => { from: string; name: string; sideEffects?: string[] } | undefined,
  options?: { identifiers?: Iterable<string> },
): import('vite').Plugin
export declare function emitLocalizedRouteHtml(
  ctx: { emitFile: (asset: { type: 'asset'; fileName: string; source: string }) => void },
  entryHtml: string,
  routes: readonly LocalizedDocsRoute[],
  options?: { base?: string; localize?: (html: string, route: LocalizedDocsRoute) => string },
): void
export declare function localizedDocsPages(options: LocalizedDocsPagesOptions): import('vite').Plugin
