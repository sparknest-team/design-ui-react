type StandaloneSource = (source: string, filename: string) => Promise<string>
type TransformPlugin = { transform?: unknown }
type TransformPlugins = TransformPlugin | TransformPlugin[]
export declare function createStandaloneDemoSource(autoImportPlugin: TransformPlugins | (() => TransformPlugins)): StandaloneSource
export declare function standaloneDemoSources(readStandaloneSource: StandaloneSource, options?: { query?: string }): import('vite').Plugin

export declare function demoSourceModules(
  resolveComponent?: (name: string) => { from: string; name: string; sideEffects?: string[] } | undefined,
  options?: { identifiers?: Iterable<string> },
): import('vite').Plugin
