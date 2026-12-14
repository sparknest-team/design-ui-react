import { Prism } from 'prism-react-renderer'
import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
} from 'react'
import {
  buildPlaygroundShareUrl,
  buildReactSandboxHtml,
  clearPackageVersionCache,
  decodePlaygroundState,
  DEFAULT_GLOBAL_ENDPOINTS,
  detectPlaygroundNetwork,
  fetchNpmPackageVersions,
  filterPackageVersions,
  isLocalPlaygroundOrigin,
  PLAYGROUND_HASH_PREFIX,
  probeLocalPackageServer,
  transpileTypeScript,
  type PlaygroundDirection,
  type PlaygroundLocale,
  type PlaygroundNetworkEndpoints,
  type PlaygroundNetworkMode,
  type PlaygroundSandboxConfig,
  type PlaygroundState,
  type PlaygroundThemeMode,
} from '../core/sandbox'
import type { PlaygroundLibrary } from './playground-react'

type Modules = Record<string, object>
type Locale = PlaygroundLocale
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

class RenderBoundary extends Component<{ children: ReactNode; onError?: (msg: string) => void }, { error?: string }> {
  state: { error?: string } = {}
  static getDerivedStateFromError(error: Error) {
    return { error: String(error) }
  }
  componentDidCatch(error: Error) {
    this.props.onError?.(error.stack ?? String(error))
  }
  render() {
    return this.state.error ? <pre className="ds-pg-error" role="alert">{this.state.error}</pre> : this.props.children
  }
}

interface WorkspaceProps {
  devMode?: boolean
  playground?: PlaygroundLibrary
  defaultMobileViewport?: boolean
  files: Record<string, DemoFileEntry>
  copyFiles?: Record<string, DemoFileEntry>
  loadModules: () => Promise<Modules>
  wrapDemo: (demo: ReactNode, locale: Locale) => ReactNode
  children: ReactNode
}

function normalizeVersion(raw?: string, fallback = '19.0.0'): string {
  if (!raw) return fallback
  return raw.replace(/^[^0-9]*/, '') || fallback
}

function defaultStarterCode(playground?: PlaygroundLibrary): string {
  const pkg = playground?.name ?? '@cedar-design/ui-react'
  return `import { useState } from "react";
import { Button } from "${pkg}";

export default function App() {
  const [count, setCount] = useState(0);
  return <Button status="primary" onClick={() => setCount(c => c + 1)}>Count: {count}</Button>;
}
`
}

export function DemoWorkspace({
  files,
  copyFiles,
  loadModules,
  wrapDemo,
  children,
  devMode = false,
  playground,
  defaultMobileViewport = false,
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
  const hashState = browserReady ? decodePlaygroundState(window.location.hash) : undefined
  const path = query?.get('demo') ?? undefined
  const mode = query?.get('mode')
  const hasKnownDemo = Boolean(path && Object.prototype.hasOwnProperty.call(files, path))
  const isStandaloneHashEdit = Boolean(hashState || mode === 'edit')

  if (!hasKnownDemo && !isStandaloneHashEdit) {
    return (
      <DemoDevMode.Provider value={devMode}>
        <DemoPlayground.Provider value={playground}>
          <DemoFiles.Provider value={workspace}>{children}</DemoFiles.Provider>
        </DemoPlayground.Provider>
      </DemoDevMode.Provider>
    )
  }

  const locale: Locale =
    hashState?.locale ??
    (path?.endsWith('.en-US.tsx') || query?.get('lang') === 'en-US' ? 'en-US' : 'zh-CN')
  const initialEntry: DemoFileEntry = hasKnownDemo
    ? (copyFiles?.[path!] ?? files[path!])
    : defaultStarterCode(playground)

  return (
    <Editor
      key={path ?? 'playground'}
      path={path}
      initial={initialEntry}
      hashState={hashState}
      edit={mode === 'edit' || Boolean(hashState)}
      initialDir={hashState?.dir ?? (query?.get('dir') === 'rtl' ? 'rtl' : 'ltr')}
      locale={locale}
      playground={playground}
      defaultMobileViewport={defaultMobileViewport}
      loadModules={loadModules}
      wrapDemo={wrapDemo}
    />
  )
}

interface EditorProps extends Pick<WorkspaceProps, 'loadModules' | 'wrapDemo' | 'playground' | 'defaultMobileViewport'> {
  path?: string
  initial: DemoFileEntry
  hashState?: Partial<PlaygroundState>
  edit: boolean
  initialDir: PlaygroundDirection
  locale: Locale
}

function renderPrismToken(token: Prism.TokenStream, index = 0): ReactNode {
  if (typeof token === 'string') return token
  if (Array.isArray(token)) return token.map(renderPrismToken)
  return (
    <span key={index} className={'dsr-token-' + token.type}>
      {renderPrismToken(token.content)}
    </span>
  )
}

interface PlaygroundSelectOption {
  value: string
  label: string
}

function PlaygroundSelect({
  value,
  label,
  ariaLabel,
  title,
  options,
  onChange,
}: {
  value: string
  label: string
  ariaLabel: string
  title?: string
  options: PlaygroundSelectOption[]
  onChange: (next: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const selectedIndex = useMemo(() => options.findIndex((item) => item.value === value), [options, value])
  const selectedLabel = selectedIndex >= 0 ? options[selectedIndex].label : value

  const openMenu = useCallback(() => {
    if (!options.length) return
    setOpen(true)
    setFocusedIndex(selectedIndex >= 0 ? selectedIndex : 0)
  }, [options.length, selectedIndex])

  const closeMenu = useCallback(() => {
    setOpen(false)
  }, [])

  useEffect(() => {
    if (!open) return
    const selectedEl = menuRef.current?.querySelector<HTMLElement>('.ds-pg-dropdown-option--selected')
    selectedEl?.scrollIntoView?.({ block: 'nearest' })
    function onPointerDown(event: Event) {
      const target = event.target as Node | null
      if (target && rootRef.current?.contains(target)) return
      setOpen(false)
    }
    function onBlur() {
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('blur', onBlur)
    }
  }, [open])

  function selectValue(next: string) {
    if (next !== value) onChange(next)
    closeMenu()
    triggerRef.current?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const len = options.length
    if (!len) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      if (!open) {
        openMenu()
        return
      }
      const base = focusedIndex >= 0 ? focusedIndex : Math.max(0, selectedIndex)
      const next = (base + delta + len) % len
      setFocusedIndex(next)
      requestAnimationFrame(() => {
        const items = menuRef.current?.querySelectorAll<HTMLElement>('.ds-pg-dropdown-option')
        items?.[next]?.scrollIntoView?.({ block: 'nearest' })
      })
    } else if (event.key === 'Home' && open) {
      event.preventDefault()
      setFocusedIndex(0)
    } else if (event.key === 'End' && open) {
      event.preventDefault()
      setFocusedIndex(len - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!open) {
        openMenu()
      } else if (focusedIndex >= 0 && options[focusedIndex]) {
        selectValue(options[focusedIndex].value)
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      closeMenu()
      triggerRef.current?.focus()
    } else if (event.key === 'Tab' && open) {
      closeMenu()
    }
  }

  return (
    <div
      ref={rootRef}
      className={'ds-pg-dropdown' + (open ? ' ds-pg-dropdown--open' : '')}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        className="ds-pg-dropdown-trigger"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={title}
        onClick={() => (open ? closeMenu() : openMenu())}
      >
        <span className="ds-pg-dropdown-label">{label}</span>
        <span className="ds-pg-dropdown-value">{selectedLabel}</span>
        <svg className="ds-pg-dropdown-caret" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2.1 3.4h5.8L5 7z" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div ref={menuRef} className="ds-pg-dropdown-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((opt, idx) => {
            const selected = opt.value === value
            const focused = idx === focusedIndex
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={
                  'ds-pg-dropdown-option' +
                  (selected ? ' ds-pg-dropdown-option--selected' : '') +
                  (focused ? ' ds-pg-dropdown-option--focused' : '')
                }
                onMouseEnter={() => setFocusedIndex(idx)}
                onClick={() => selectValue(opt.value)}
              >
                <span className="ds-pg-dropdown-option-text">{opt.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function resolveInitialPlaygroundVersion(
  fromHash: string | undefined,
  allowLocalMode: boolean,
  fallbackVersion: string,
): string {
  if (fromHash && (fromHash !== 'local' || allowLocalMode)) return fromHash
  return allowLocalMode ? 'local' : fallbackVersion
}

function readHostTheme(): PlaygroundThemeMode {
  if (typeof document === 'undefined') return 'light'
  const root = document.documentElement
  return root.dataset.theme === 'dark' ||
    root.getAttribute('cedar-theme') === 'dark' ||
    root.getAttribute('maple-theme') === 'dark'
    ? 'dark'
    : 'light'
}

function Editor({
  path,
  initial,
  hashState,
  edit,
  initialDir,
  locale,
  playground,
  defaultMobileViewport = false,
  loadModules,
  wrapDemo,
}: EditorProps) {
  const en = locale === 'en-US'
  const [localPackageBaseUrl, setLocalPackageBaseUrl] = useState<string | undefined>(undefined)
  const sandboxConfig = useMemo<PlaygroundSandboxConfig>(
    () => ({
      framework: 'react',
      packageName: playground?.name ?? '@cedar-design/ui-react',
      currentVersion: normalizeVersion(playground?.version, '0.1.0-alpha.0'),
      iconsPackage: playground?.iconsName,
      iconsVersion: playground?.iconsVersion ? normalizeVersion(playground.iconsVersion) : undefined,
      frameworkVersion: normalizeVersion(playground?.reactVersion, '19.2.0'),
      localPackageBaseUrl,
    }),
    [playground, localPackageBaseUrl],
  )

  const allowLocal = useMemo(() => isLocalPlaygroundOrigin() || Boolean(localPackageBaseUrl), [localPackageBaseUrl])
  const initialCodeSync = hashState?.code ?? (typeof initial === 'string' ? initial : '')
  const [originalSource, setOriginalSource] = useState(typeof initial === 'string' ? initial : '')
  const [draft, setDraft] = useState(initialCodeSync)
  const [uiVersion, setUiVersion] = useState(() =>
    resolveInitialPlaygroundVersion(hashState?.uiVersion, isLocalPlaygroundOrigin(), sandboxConfig.currentVersion),
  )
  const [frameworkVersion, setFrameworkVersion] = useState(() =>
    resolveInitialPlaygroundVersion(
      hashState?.frameworkVersion,
      isLocalPlaygroundOrigin(),
      sandboxConfig.frameworkVersion,
    ),
  )
  const [tsVersion, setTsVersion] = useState(hashState?.tsVersion ?? 'auto')
  const [theme, setTheme] = useState<PlaygroundThemeMode>(() => hashState?.theme ?? readHostTheme())
  const [dir, setDir] = useState<PlaygroundDirection>(initialDir)
  const [mobileViewport, setMobileViewport] = useState(
    () => defaultMobileViewport || sandboxConfig.packageName.includes('maple'),
  )
  const [uiVersions, setUiVersions] = useState<string[]>(() =>
    Array.from(new Set([sandboxConfig.currentVersion, ...(uiVersion !== 'local' ? [uiVersion] : [])])),
  )
  const [reactVersions, setReactVersions] = useState<string[]>(() =>
    Array.from(new Set([sandboxConfig.frameworkVersion, ...(frameworkVersion !== 'local' ? [frameworkVersion] : [])])),
  )
  const [tsVersions, setTsVersions] = useState<string[]>([])
  const [networkMode, setNetworkMode] = useState<PlaygroundNetworkMode>('auto')
  const [networkEndpoints, setNetworkEndpoints] = useState<PlaygroundNetworkEndpoints>(DEFAULT_GLOBAL_ENDPOINTS)
  const [networkSeq, setNetworkSeq] = useState(0)
  const [probedNetworkKey, setProbedNetworkKey] = useState('')
  const currentNetworkKey = `${networkMode}:${networkSeq}`
  const networkReady = probedNetworkKey === currentNetworkKey
  const [shareHint, setShareHint] = useState('')
  const [compiledKey, setCompiledKey] = useState('')
  const [error, setError] = useState('')

  const needsTrustConfirmation = Boolean(hashState?.code && uiVersion === 'local' && frameworkVersion === 'local')
  const [trustedLocalShared, setTrustedLocalShared] = useState(!needsTrustConfirmation)
  const [runSeq, setRunSeq] = useState(() => (initialCodeSync && !needsTrustConfirmation ? 1 : 0))
  const [executedCode, setExecutedCode] = useState(() => (initialCodeSync && !needsTrustConfirmation ? initialCodeSync : ''))
  const [Demo, setDemo] = useState<ComponentType>()
  const [sandboxHtml, setSandboxHtml] = useState('')
  const [autoRun, setAutoRun] = useState(true)
  const mounted = useRef(true)
  const highlightRef = useRef<HTMLPreElement>(null)
  const gutterRef = useRef<HTMLDivElement>(null)
  const autoRunTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const isCdnMode = uiVersion !== 'local' || frameworkVersion !== 'local'
  const compileTargetKey = `${runSeq}|${uiVersion}|${frameworkVersion}|${tsVersion}|${theme}|${dir}|${locale}|${networkMode}|${networkEndpoints.region}|${networkEndpoints.cdnBase}`
  const compiling = Boolean(executedCode && (isCdnMode || trustedLocalShared) && compiledKey !== compileTargetKey)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (autoRunTimer.current) clearTimeout(autoRunTimer.current)
    }
  }, [])

  // Apply host theme & direction attributes for local preview mode
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.setProperty('color-scheme', theme)
    if (sandboxConfig.packageName.includes('cedar')) {
      root.setAttribute('cedar-theme', theme)
    } else if (sandboxConfig.packageName.includes('maple')) {
      root.setAttribute('maple-theme', theme)
    }
  }, [theme, sandboxConfig.packageName])

  // Load initial file entry if lazy
  useEffect(() => {
    if (typeof initial !== 'function') return
    let active = true
    void initial()
      .then((source) => {
        if (!active) return
        setOriginalSource(source)
        if (!hashState?.code) {
          setDraft(source)
          setExecutedCode(source)
          setRunSeq((n) => n + 1)
        }
      })
      .catch((cause) => {
        if (active) setError(String(cause))
      })
    return () => {
      active = false
    }
  }, [initial, hashState?.code])

  useEffect(() => {
    if (!edit) return
    let active = true
    void probeLocalPackageServer().then((url) => {
      if (active && url) setLocalPackageBaseUrl(url)
    })
    return () => {
      active = false
    }
  }, [edit])

  // Detect network connectivity (prefer global, auto-fallback to CN mirrors) and fetch npm version lists in edit mode
  useEffect(() => {
    if (!edit) return
    let active = true
    const force = networkSeq > 0
    void detectPlaygroundNetwork({
      mode: networkMode,
      force,
      custom: sandboxConfig.network,
    }).then((endpoints) => {
      if (!active) return
      setNetworkEndpoints(endpoints)
      setProbedNetworkKey(currentNetworkKey)
      if (force) clearPackageVersionCache()
      return Promise.all([
        fetchNpmPackageVersions(sandboxConfig.packageName, {
          limit: 30,
          includePrerelease: true,
          fallback: [sandboxConfig.currentVersion],
          networkMode,
          endpoints,
        }),
        fetchNpmPackageVersions('react', {
          minMajor: 18,
          limit: 35,
          fallback: [sandboxConfig.frameworkVersion, '19.1.0', '18.3.1'],
          networkMode,
          endpoints,
        }),
        fetchNpmPackageVersions('typescript', {
          minMajor: 5,
          limit: 30,
          fallback: ['5.8.3', '5.7.3', '5.6.3', '5.5.4', '5.4.5'],
          networkMode,
          endpoints,
        }),
      ]).then(([uiList, reactList, tsList]) => {
        if (!active) return
        setUiVersions(
          filterPackageVersions([sandboxConfig.currentVersion, ...uiList], {
            limit: 30,
            includePrerelease: true,
          }),
        )
        setReactVersions(
          filterPackageVersions([sandboxConfig.frameworkVersion, ...reactList], {
            minMajor: 18,
            limit: 35,
          }),
        )
        setTsVersions(tsList)
      })
    })
    return () => {
      active = false
    }
  }, [edit, sandboxConfig, networkMode, networkSeq, currentNetworkKey])

  // Listen for runtime errors reported by isolated sandbox iframe
  useEffect(() => {
    if (!isCdnMode) return
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; message?: string } | null
      if (!data || typeof data !== 'object') return
      if (data.type === 'ds-playground-error' && typeof data.message === 'string') {
        setError(data.message)
        setCompiledKey(compileTargetKey)
      } else if (data.type === 'ds-playground-ready') {
        setCompiledKey(compileTargetKey)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [isCdnMode, compileTargetKey])

  const triggerRun = useCallback(
    (source: string) => {
      if (autoRunTimer.current) clearTimeout(autoRunTimer.current)
      setTrustedLocalShared(true)
      setExecutedCode(source)
      setRunSeq((n) => n + 1)
    },
    [],
  )

  const handleDraftChange = useCallback(
    (next: string) => {
      setDraft(next)
      if (!autoRun || (!isCdnMode && !trustedLocalShared)) return
      if (autoRunTimer.current) clearTimeout(autoRunTimer.current)
      autoRunTimer.current = setTimeout(() => {
        if (!mounted.current) return
        setExecutedCode(next)
        setRunSeq((n) => n + 1)
      }, 420)
    },
    [autoRun, isCdnMode, trustedLocalShared],
  )

  const handleEditorScroll = useCallback((event: UIEvent<HTMLTextAreaElement>) => {
    const el = event.currentTarget
    if (highlightRef.current) {
      highlightRef.current.scrollTop = el.scrollTop
      highlightRef.current.scrollLeft = el.scrollLeft
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = el.scrollTop
    }
  }, [])

  const highlightedCode = useMemo(
    () => renderPrismToken(Prism.tokenize(draft.endsWith('\n') ? draft + ' ' : draft, Prism.languages.tsx)),
    [draft],
  )
  const lineCount = useMemo(() => Math.max(1, draft.split('\n').length), [draft])

  // Compile & execute whenever runSeq or version/environment settings change
  useEffect(() => {
    if (!executedCode || (!isCdnMode && !trustedLocalShared)) return
    let current = true

    async function compileAndRun() {
      try {
        let resolvedLocalBase = localPackageBaseUrl
        if (isCdnMode && uiVersion === 'local' && !resolvedLocalBase) {
          resolvedLocalBase = await probeLocalPackageServer()
          if (current && resolvedLocalBase) setLocalPackageBaseUrl(resolvedLocalBase)
        }
        const effectiveConfig = resolvedLocalBase
          ? { ...sandboxConfig, localPackageBaseUrl: resolvedLocalBase }
          : sandboxConfig
        const endpoints =
          isCdnMode || tsVersion !== 'auto'
            ? networkReady
              ? networkEndpoints
              : await detectPlaygroundNetwork({
                  mode: networkMode,
                  custom: effectiveConfig.network,
                })
            : networkEndpoints
        if (!current) return
        if (isCdnMode) {
          let compiledCode: string
          let diagnostics: string[] = []
          if (tsVersion !== 'auto') {
            const res = await transpileTypeScript(executedCode, {
              tsVersion,
              jsx: 'react',
              moduleFormat: 'esm',
              fileName: 'App.tsx',
              endpoints,
            })
            compiledCode = res.code
            diagnostics = res.diagnostics
          } else {
            const { transform } = await import('sucrase')
            compiledCode = transform(executedCode, {
              transforms: ['typescript', 'jsx'],
              jsxRuntime: 'automatic',
              production: true,
            }).code
          }
          if (!current) return
          const html = buildReactSandboxHtml({
            config: effectiveConfig,
            state: {
              code: executedCode,
              uiVersion,
              frameworkVersion,
              tsVersion,
              theme,
              dir,
              locale,
            },
            compiledCode,
            endpoints,
          })
          setDemo(undefined)
          setSandboxHtml(html)
          setError(diagnostics.length ? diagnostics.join('\n') : '')
          return
        }

        // Local fast-path: compile to CJS and execute against live workspace modules
        const modules = await loadModules()
        let code: string
        let diagnostics: string[] = []
        if (tsVersion !== 'auto') {
          const res = await transpileTypeScript(executedCode, {
            tsVersion,
            jsx: 'react',
            moduleFormat: 'cjs',
            fileName: 'App.tsx',
            endpoints,
          })
          code = res.code
          diagnostics = res.diagnostics
        } else {
          const { transform } = await import('sucrase')
          code = transform(executedCode, {
            transforms: ['typescript', 'jsx', 'imports'],
            jsxRuntime: 'automatic',
            production: true,
          }).code
        }
        const exports: { default?: ComponentType } = {}
        const requireModule = (name: string) => {
          if (!Object.prototype.hasOwnProperty.call(modules, name)) {
            throw new Error(
              (en
                ? 'Unavailable local import (switch UI or React version to CDN mode to load external npm packages): '
                : '本地模式不支持该模块（如需引入外部包，请切换 UI 或 React 版本使用 CDN 沙箱）：') + name,
            )
          }
          return { ...modules[name], __esModule: true }
        }
        const globals = modules['virtual:demo-globals'] ?? {}
        const compileModule = new Function(...Object.keys(globals), 'return function(require, exports) {' + code + '\n}')
        compileModule(...Object.values(globals))(requireModule, exports)
        if (!exports.default) throw new Error(en ? 'Missing default export' : '缺少默认导出')
        if (current) {
          setSandboxHtml('')
          setDemo(() => exports.default)
          setError(diagnostics.length ? diagnostics.join('\n') : '')
          setCompiledKey(compileTargetKey)
        }
      } catch (cause) {
        if (current) {
          setDemo(undefined)
          setSandboxHtml('')
          setError(String(cause))
          setCompiledKey(compileTargetKey)
        }
      }
    }
    void compileAndRun()
    return () => {
      current = false
    }
  }, [compileTargetKey, executedCode, isCdnMode, trustedLocalShared, uiVersion, frameworkVersion, tsVersion, theme, dir, locale, sandboxConfig, loadModules, en, networkMode, networkEndpoints, networkReady, localPackageBaseUrl])

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && (event.key === 'Enter' || event.key.toLowerCase() === 's')) {
      event.preventDefault()
      triggerRun(draft)
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      const el = event.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = draft.slice(0, start) + '  ' + draft.slice(end)
      setDraft(next)
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2
      })
    }
  }

  async function handleShare() {
    const shareUrl = buildPlaygroundShareUrl(
      window.location.href,
      {
        code: draft,
        uiVersion,
        frameworkVersion,
        tsVersion,
        theme,
        dir,
        locale,
      },
      path,
    )
    window.history.replaceState({}, '', shareUrl)
    try {
      await navigator.clipboard.writeText(shareUrl)
      setShareHint(en ? 'Repro URL copied' : '已复制复现链接')
    } catch {
      setShareHint(en ? 'URL updated in address bar' : '复现链接已更新至地址栏')
    }
    setTimeout(() => {
      if (mounted.current) setShareHint('')
    }, 2200)
  }

  function handleReset() {
    const base = originalSource || defaultStarterCode(playground)
    setDraft(base)
    setUiVersion(allowLocal ? 'local' : sandboxConfig.currentVersion)
    setFrameworkVersion(allowLocal ? 'local' : sandboxConfig.frameworkVersion)
    setTsVersion('auto')
    setError('')
    const url = new URL(window.location.href)
    if (url.hash.slice(1).startsWith(PLAYGROUND_HASH_PREFIX)) {
      url.hash = ''
      window.history.replaceState({}, '', url.href)
    }
    triggerRun(base)
  }

  if (!edit) {
    return (
      <div className="dsr-workspace" lang={locale} dir={dir}>
        {error && <pre className="ds-pg-error" role="alert">{error}</pre>}
        {Demo && executedCode && (
          <RenderBoundary key={runSeq}>
            <div className="dsr-workspace-preview">{wrapDemo(<Demo />, locale)}</div>
          </RenderBoundary>
        )}
      </div>
    )
  }

  const fileName = path?.split('/').pop() ?? 'App.tsx'
  const brandTitle = sandboxConfig.packageName.includes('maple') ? 'Maple React Playground' : 'Cedar React Playground'
  const networkSummary = !networkReady
    ? en
      ? 'probing…'
      : '探测中…'
    : networkEndpoints.region === 'global'
      ? en
        ? 'global'
        : '外网'
      : en
        ? 'cn mirror'
        : '国内镜像'
  const envBadge = `${sandboxConfig.packageName}@${uiVersion === 'local' ? 'local' : uiVersion} · react@${frameworkVersion === 'local' ? 'local' : frameworkVersion} · ts@${tsVersion} · ${networkEndpoints.region}`

  return (
    <div className="ds-pg" lang={locale}>
      <header className="ds-pg-header">
        <div className="ds-pg-group">
          <span className="ds-pg-brand">
            <span className="ds-pg-brand-dot" aria-hidden="true" />
            <span>{brandTitle}</span>
          </span>
          <PlaygroundSelect
            label="UI"
            ariaLabel={en ? 'UI library version' : '组件库版本'}
            value={uiVersion}
            options={[
              ...(allowLocal
                ? [
                    {
                      value: 'local',
                      label: en ? `local · ${sandboxConfig.currentVersion}` : `本地 · ${sandboxConfig.currentVersion}`,
                    },
                  ]
                : []),
              ...uiVersions.map((v) => ({ value: v, label: `v${v}` })),
            ]}
            onChange={(next) => {
              setUiVersion(next)
              if (!executedCode && draft) triggerRun(draft)
            }}
          />
          <PlaygroundSelect
            label="React"
            ariaLabel={en ? 'React version' : 'React 版本'}
            value={frameworkVersion}
            options={[
              ...(allowLocal
                ? [
                    {
                      value: 'local',
                      label: en
                        ? `local · ${sandboxConfig.frameworkVersion}`
                        : `本地 · ${sandboxConfig.frameworkVersion}`,
                    },
                  ]
                : []),
              ...reactVersions.map((v) => ({ value: v, label: `v${v}` })),
            ]}
            onChange={(next) => {
              setFrameworkVersion(next)
              if (!executedCode && draft) triggerRun(draft)
            }}
          />
          <PlaygroundSelect
            label="TS"
            ariaLabel={en ? 'TypeScript version' : 'TypeScript 版本'}
            value={tsVersion}
            options={[
              { value: 'auto', label: en ? 'fast (sucrase)' : '极速 (sucrase)' },
              ...tsVersions.map((v) => ({ value: v, label: `v${v}` })),
            ]}
            onChange={(next) => {
              setTsVersion(next)
              if (!executedCode && draft) triggerRun(draft)
            }}
          />
          <PlaygroundSelect
            label={en ? 'CDN' : '源'}
            ariaLabel={en ? 'CDN source' : 'CDN 镜像源'}
            title={`${networkEndpoints.registryBase} | ${networkEndpoints.cdnBase} | ${networkEndpoints.esmBase}`}
            value={networkMode}
            options={[
              { value: 'auto', label: en ? `Auto (${networkSummary})` : `自动 (${networkSummary})` },
              { value: 'global', label: en ? 'Global (esm.sh)' : '外网 (esm.sh)' },
              { value: 'cn', label: en ? 'CN Mirror' : '国内镜像' },
            ]}
            onChange={(next) => {
              setNetworkMode(next as PlaygroundNetworkMode)
              setNetworkSeq((n) => n + 1)
            }}
          />
        </div>
        <div className="ds-pg-group">
          <button
            type="button"
            className={'ds-pg-btn' + (autoRun ? ' ds-pg-btn--active' : '')}
            onClick={() => setAutoRun((prev) => !prev)}
          >
            {en ? (autoRun ? 'Auto' : 'Manual') : autoRun ? '自动运行' : '手动运行'}
          </button>
          <button
            type="button"
            className="ds-pg-btn"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? (en ? 'Light' : '亮色') : (en ? 'Dark' : '暗色')}
          </button>
          <button
            type="button"
            className="ds-pg-btn"
            onClick={() => setDir((prev) => (prev === 'rtl' ? 'ltr' : 'rtl'))}
          >
            {dir.toUpperCase()}
          </button>
          <button
            type="button"
            className={'ds-pg-btn' + (mobileViewport ? ' ds-pg-btn--active' : '')}
            onClick={() => setMobileViewport((prev) => !prev)}
          >
            {mobileViewport ? (en ? 'Mobile 375px' : '手机 375px') : (en ? 'Desktop' : '桌面视口')}
          </button>
          <button type="button" className="ds-pg-btn" onClick={handleReset}>
            {en ? 'Reset' : '重置'}
          </button>
          <button type="button" className="ds-pg-btn" onClick={() => void handleShare()}>
            {en ? 'Share URL' : '复制复现链接'}
          </button>
          <button type="button" className="ds-pg-btn ds-pg-btn--primary" onClick={() => triggerRun(draft)}>
            {en ? 'Run' : '运行'}
          </button>
        </div>
      </header>
      {shareHint && (
        <div className="ds-pg-toast" role="status">
          <span className="ds-pg-toast-icon" aria-hidden="true">✓</span>
          <span>{shareHint}</span>
        </div>
      )}

      {!isCdnMode && !trustedLocalShared && (
        <div className="ds-pg-banner">
          <span>
            {en
              ? 'This shared code targets local host mode. Review the code before running, or switch UI/React version to run inside an isolated CDN sandbox.'
              : '该分享链接处于本地运行模式，请确认代码安全后再运行，或切换 UI / React 版本在隔离沙箱中运行。'}
          </span>
          <button type="button" className="ds-pg-btn ds-pg-btn--primary" onClick={() => triggerRun(draft)}>
            {en ? 'Run code' : '确认运行'}
          </button>
        </div>
      )}

      <div className="ds-pg-body">
        <section className="ds-pg-pane ds-pg-pane--editor">
          <div className="ds-pg-pane-bar">
            <span className="ds-pg-tab">{fileName}</span>
            <span>{compiling ? (en ? 'Compiling…' : '编译中…') : (en ? 'Ctrl/Cmd + Enter' : 'Ctrl/Cmd + Enter 立即运行')}</span>
          </div>
          <div className="ds-pg-code-wrap" dir="ltr">
            <div ref={gutterRef} className="ds-pg-gutter" aria-hidden="true">
              {Array.from({ length: lineCount }, (_, i) => (
                <span key={i} className="ds-pg-gutter-line">{i + 1}</span>
              ))}
            </div>
            <div className="ds-pg-editor-surface">
              <pre ref={highlightRef} className="ds-pg-highlight" aria-hidden="true">
                <code>{highlightedCode}</code>
              </pre>
              <textarea
                id="dsr-edit"
                className="ds-pg-textarea"
                aria-label={fileName}
                dir="ltr"
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                value={draft}
                onScroll={handleEditorScroll}
                onKeyDown={handleKeyDown}
                onChange={(event) => handleDraftChange(event.target.value)}
              />
            </div>
          </div>
          {error && <pre className="ds-pg-error" role="alert">{error}</pre>}
        </section>

        <section className="ds-pg-pane">
          <div className="ds-pg-pane-bar">
            <span className="ds-pg-tab">{en ? 'Preview' : '实时预览'}</span>
            <span className="ds-pg-env-pill" title={envBadge}>{envBadge}</span>
          </div>
          <div className={'ds-pg-preview-stage' + (mobileViewport ? ' ds-pg-preview-stage--mobile' : '')}>
            {isCdnMode ? (
              sandboxHtml && (
                <iframe
                  key={`${runSeq}-${uiVersion}-${frameworkVersion}-${tsVersion}-${theme}-${dir}-${networkEndpoints.region}-${networkEndpoints.cdnBase}`}
                  className="ds-pg-frame"
                  title={en ? 'Playground preview' : '在线预览沙箱'}
                  sandbox="allow-scripts allow-modals allow-forms allow-popups"
                  srcDoc={sandboxHtml}
                />
              )
            ) : (
              <div className="ds-pg-preview-host" dir={dir}>
                {Demo && executedCode && (
                  <RenderBoundary key={runSeq} onError={setError}>
                    <div className="dsr-workspace-preview">{wrapDemo(<Demo />, locale)}</div>
                  </RenderBoundary>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
