import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react'
import type { PlaygroundLibrary } from './playground-react'

type Modules = Record<string, object>
type Locale = 'zh-CN' | 'en-US'
export type DemoFileEntry = string | (() => Promise<string>)

export const DemoDevMode = createContext(false)
export const DemoPlayground = createContext<PlaygroundLibrary | undefined>(undefined)

interface DemoWorkspaceContextValue {
  paths: ReadonlyMap<string, string>
  knownFiles: ReadonlySet<string>
  copyFiles?: Record<string, DemoFileEntry>
  browserReady: boolean
}

const DemoFiles = createContext<DemoWorkspaceContextValue | undefined>(undefined)
const subscribeToHydration = () => () => {}

export function useDemoCopySource(source: string | undefined, locale: Locale, sourcePath?: string) {
  const workspace = useContext(DemoFiles)
  const file =
    sourcePath && workspace?.knownFiles.has(sourcePath)
      ? sourcePath
      : source !== undefined
        ? workspace?.paths.get(locale + '\0' + source)
        : undefined
  const entry = file ? workspace?.copyFiles?.[file] : undefined
  const syncValue = typeof entry === 'string' ? entry : undefined
  const load = useCallback(async () => {
    if (typeof entry === 'string') return entry
    if (typeof entry === 'function') return entry()
    return undefined
  }, [entry])
  return { syncValue, load, hasCopySource: entry !== undefined }
}

export function useDemoLinks(source: string | undefined, locale: Locale, sourcePath?: string) {
  const workspace = useContext(DemoFiles)
  if (!workspace) return undefined
  const file =
    sourcePath && workspace.knownFiles.has(sourcePath)
      ? sourcePath
      : source !== undefined
        ? workspace.paths.get(locale + '\0' + source)
        : undefined
  if (!file) return undefined
  return {
    file,
    edit: demoHref(file, 'edit', workspace.browserReady),
    preview: demoHref(file, 'preview', workspace.browserReady),
  }
}

function demoHref(file: string, mode: 'edit' | 'preview', browserReady: boolean) {
  const url = browserReady ? new URL(window.location.href) : undefined
  const query = url?.searchParams ?? new URLSearchParams()
  query.set('demo', file)
  query.set('mode', mode)
  query.set('dir', browserReady && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr')
  if (!url) return '?' + query.toString()
  url.hash = ''
  return url.href
}

class RenderBoundary extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {}
  static getDerivedStateFromError(error: Error) {
    return { error: String(error) }
  }
  render() {
    return this.state.error ? <pre role="alert">{this.state.error}</pre> : this.props.children
  }
}

interface WorkspaceProps {
  devMode?: boolean
  playground?: PlaygroundLibrary
  files: Record<string, DemoFileEntry>
  copyFiles?: Record<string, DemoFileEntry>
  loadModules: () => Promise<Modules>
  wrapDemo: (demo: ReactNode, locale: Locale) => ReactNode
  children: ReactNode
}

export function DemoWorkspace({
  files,
  copyFiles,
  loadModules,
  wrapDemo,
  children,
  devMode = false,
  playground,
}: WorkspaceProps) {
  const { paths, knownFiles } = useMemo(() => {
    const map = new Map<string, string>()
    const known = new Set<string>()
    for (const [path, entry] of Object.entries(files)) {
      known.add(path)
      if (typeof entry === 'string') {
        map.set((path.endsWith('.en-US.tsx') ? 'en-US' : 'zh-CN') + '\0' + entry, path)
      }
    }
    return { paths: map, knownFiles: known }
  }, [files])
  const browserReady = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  )
  const workspace = useMemo(
    () => ({ paths, knownFiles, copyFiles, browserReady }),
    [paths, knownFiles, copyFiles, browserReady],
  )
  const query = browserReady ? new URLSearchParams(window.location.search) : undefined
  const path = query?.get('demo')
  if (!path || !Object.prototype.hasOwnProperty.call(files, path)) {
    return (
      <DemoDevMode.Provider value={devMode}>
        <DemoPlayground.Provider value={playground}>
          <DemoFiles.Provider value={workspace}>{children}</DemoFiles.Provider>
        </DemoPlayground.Provider>
      </DemoDevMode.Provider>
    )
  }
  const locale = path.endsWith('.en-US.tsx') ? 'en-US' : 'zh-CN'
  return (
    <Editor
      key={path}
      path={path}
      initial={files[path]}
      edit={query?.get('mode') === 'edit'}
      dir={query?.get('dir') === 'rtl' ? 'rtl' : 'ltr'}
      locale={locale}
      loadModules={loadModules}
      wrapDemo={wrapDemo}
    />
  )
}

interface EditorProps extends Pick<WorkspaceProps, 'loadModules' | 'wrapDemo'> {
  path: string
  initial: DemoFileEntry
  edit: boolean
  dir: 'ltr' | 'rtl'
  locale: Locale
}

function Editor({ path, initial, edit, dir, locale, loadModules, wrapDemo }: EditorProps) {
  const [draft, setDraft] = useState(() => (typeof initial === 'string' ? initial : ''))
  const [run, setRun] = useState<{ source: string } | undefined>(() =>
    typeof initial === 'string' ? { source: initial } : undefined,
  )
  const [Demo, setDemo] = useState<ComponentType>()
  const [error, setError] = useState('')
  const en = locale === 'en-US'

  useEffect(() => {
    if (typeof initial !== 'function') return
    let active = true
    void initial()
      .then((source) => {
        if (!active) return
        setDraft(source)
        setRun({ source })
      })
      .catch((cause) => {
        if (active) setError(String(cause))
      })
    return () => {
      active = false
    }
  }, [initial])

  useEffect(() => {
    if (!run) return
    let current = true
    async function compile() {
      try {
        const [{ transform }, modules] = await Promise.all([import('sucrase'), loadModules()])
        const { code } = transform(run!.source, {
          transforms: ['typescript', 'jsx', 'imports'],
          jsxRuntime: 'automatic',
          production: true,
        })
        const exports: { default?: ComponentType } = {}
        const requireModule = (name: string) => {
          if (!Object.prototype.hasOwnProperty.call(modules, name)) {
            throw new Error((en ? 'Unavailable import: ' : '无法加载模块：') + name)
          }
          return { ...modules[name], __esModule: true }
        }
        // Only bundled example files or text explicitly run in this editor reach the compiler.
        const globals = modules['virtual:demo-globals'] ?? {}
        // A separate function scope lets the edited file shadow any auto-import.
        const compileModule = new Function(...Object.keys(globals), 'return function(require, exports) {' + code + '\n}')
        compileModule(...Object.values(globals))(requireModule, exports)
        if (!exports.default) throw new Error(en ? 'Missing default export' : '缺少默认导出')
        if (current) {
          setDemo(() => exports.default)
          setError('')
        }
      } catch (cause) {
        if (current) {
          setDemo(undefined)
          setError(String(cause))
        }
      }
    }
    void compile()
    return () => {
      current = false
    }
  }, [run, loadModules, en])
  return (
    <div className="dsr-workspace" lang={locale} dir={dir}>
      {edit && (
        <div className="dsr-editor">
          <div>
            <label htmlFor="dsr-edit">{path.split('/').pop()}</label>
            <button type="button" onClick={() => setRun({ source: draft })}>
              {en ? 'Run' : '运行'}
            </button>
          </div>
          <textarea
            id="dsr-edit"
            dir="ltr"
            spellCheck={false}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
      )}
      {error && <pre role="alert">{error}</pre>}
      {Demo && run && (
        <RenderBoundary key={run.source}>
          <div className="dsr-workspace-preview">{wrapDemo(<Demo />, locale)}</div>
        </RenderBoundary>
      )}
    </div>
  )
}
