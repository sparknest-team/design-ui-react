import {
  Component,
  createContext,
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
export const DemoDevMode = createContext(false)
export const DemoPlayground = createContext<PlaygroundLibrary | undefined>(undefined)
const DemoFiles = createContext<
  { paths: ReadonlyMap<string, string>; copyFiles?: Record<string, string>; browserReady: boolean } | undefined
>(undefined)
const subscribeToHydration = () => () => {}

export function useDemoCopySource(source: string, locale: Locale, sourcePath?: string) {
  const workspace = useContext(DemoFiles)
  if (!workspace?.copyFiles) return undefined
  const file = sourcePath ?? workspace.paths.get(locale + '\0' + source)
  if (!file) return undefined
  return workspace.copyFiles[file]
}

export function useDemoLinks(source: string, locale: Locale, sourcePath?: string) {
  const workspace = useContext(DemoFiles)
  if (!workspace) return undefined
  const file = sourcePath ?? workspace.paths.get(locale + '\0' + source)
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
  files: Record<string, string>
  copyFiles?: Record<string, string>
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
  const paths = useMemo(
    () =>
      new Map(
        Object.entries(files).map(([path, code]) => [(path.endsWith('.en-US.tsx') ? 'en-US' : 'zh-CN') + '\0' + code, path]),
      ),
    [files],
  )
  const browserReady = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  )
  const workspace = useMemo(() => ({ paths, copyFiles, browserReady }), [paths, copyFiles, browserReady])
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
  initial: string
  edit: boolean
  dir: 'ltr' | 'rtl'
  locale: Locale
}

function Editor({ path, initial, edit, dir, locale, loadModules, wrapDemo }: EditorProps) {
  const [draft, setDraft] = useState(initial)
  const [run, setRun] = useState({ source: initial })
  const [Demo, setDemo] = useState<ComponentType>()
  const [error, setError] = useState('')
  const en = locale === 'en-US'
  useEffect(() => {
    let current = true
    async function compile() {
      try {
        const [{ transform }, modules] = await Promise.all([import('sucrase'), loadModules()])
        const { code } = transform(run.source, {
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
      {Demo && (
        <RenderBoundary key={run.source}>
          <div className="dsr-workspace-preview">{wrapDemo(<Demo />, locale)}</div>
        </RenderBoundary>
      )}
    </div>
  )
}
