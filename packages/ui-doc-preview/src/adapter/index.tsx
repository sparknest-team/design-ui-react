import { Prism } from 'prism-react-renderer'
import { useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DemoDevMode, useDemoCopySource, useDemoLinks } from './workspace'

export { DemoWorkspace, type DemoFileEntry } from './workspace'
export {
  buildImportMap,
  buildPlaygroundShareUrl,
  buildReactSandboxHtml,
  buildTypeScriptModuleUrls,
  buildVueCompilerUrls,
  clearPackageVersionCache,
  clearPlaygroundNetworkCache,
  compareSemverDesc,
  decodePlaygroundState,
  DEFAULT_CN_ENDPOINTS,
  DEFAULT_GLOBAL_ENDPOINTS,
  detectPlaygroundNetwork,
  encodePlaygroundState,
  extractBareSpecifiers,
  fetchNpmPackageVersions,
  filterPackageVersions,
  isLocalPlaygroundOrigin,
  PLAYGROUND_HASH_PREFIX,
  transpileTypeScript,
} from '../core/sandbox'
export type {
  DetectNetworkOptions,
  PlaygroundDirection,
  PlaygroundEsmStrategy,
  PlaygroundFramework,
  PlaygroundLocale,
  PlaygroundNetworkChannel,
  PlaygroundNetworkEndpoints,
  PlaygroundNetworkMode,
  PlaygroundNetworkOverrides,
  PlaygroundSandboxConfig,
  PlaygroundState,
  PlaygroundThemeMode,
} from '../core/sandbox'

type DemoLocale = 'zh-CN' | 'en-US'
const useSourceLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect
const labels = {
  'zh-CN': {
    source: '查看源码',
    hide: '收起源码',
    copy: '复制源码',
    copied: '已复制',
    manual: '源码已选中，请手动复制。',
  },
  'en-US': {
    source: 'View source',
    hide: 'Hide source',
    copy: 'Copy source',
    copied: 'Copied',
    manual: 'Source selected. Copy it using your browser.',
  },
}

export interface DemoSourceProps {
  sourcePath?: string
  source?: string
  loadSource?: () => Promise<string>
  copySource?: string
  locale?: DemoLocale
  collapsible?: boolean
}

function renderToken(token: Prism.TokenStream, index = 0): ReactNode {
  if (typeof token === 'string') return token
  if (Array.isArray(token)) return token.map(renderToken)
  return (
    <span key={index} className={'dsr-token-' + token.type}>
      {renderToken(token.content)}
    </span>
  )
}

function HighlightedSource({ source }: { source: string }) {
  const content = useMemo(() => renderToken(Prism.tokenize(source, Prism.languages.tsx)), [source])
  return (
    <pre dir="ltr">
      <code>{content}</code>
    </pre>
  )
}

const paths = {
  copy: 'M8 8h11v12H8z M15 8V4H4v12h4',
  copied: 'm4 12 5 5L20 6',
  expand: 'm7 8 5-5 5 5 M7 16l5 5 5-5',
  collapse: 'm7 3 5 5 5-5 M7 21l5-5 5 5',
  preview: 'M14 4h6v6 M20 4l-9 9 M10 5H5v14h14v-5',
  editor: 'm14 5 5 5 M4 20l5-1L21 7l-5-5L4 14z',
}

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

function findScrollableAncestor(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null
  while (node && node !== document.body && node !== document.documentElement) {
    const { overflowY } = window.getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
    node = node.parentElement
  }
  return null
}

function instantScrollBy(scroller: HTMLElement | null, delta: number) {
  if (scroller) {
    try {
      scroller.scrollBy({ top: delta, behavior: 'instant' })
    } catch {
      scroller.scrollTop += delta
    }
    return
  }
  try {
    window.scrollBy({ top: delta, behavior: 'instant' })
  } catch {
    window.scrollBy(0, delta)
  }
}

export function DemoSource({
  source,
  loadSource,
  copySource,
  sourcePath,
  locale = 'zh-CN',
  collapsible = false,
}: DemoSourceProps) {
  const [expanded, setExpanded] = useState(false)
  const [loadedSource, setLoadedSource] = useState<string | undefined>(undefined)
  const [loadedKey, setLoadedKey] = useState<string | undefined>(undefined)
  const [result, setResult] = useState<{ source: string; locale: DemoLocale; status: 'copied' | 'manual' }>()
  const latestCopy = useRef<symbol | null>(null)
  const manual = useRef<HTMLTextAreaElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const pendingCollapseTop = useRef<number | null>(null)
  const id = useId()
  const devMode = useContext(DemoDevMode)
  const sourceKey = sourcePath ?? ''
  const resolvedSource = source ?? (loadedKey === sourceKey ? loadedSource : undefined)
  const links = useDemoLinks(resolvedSource, locale, sourcePath)
  const copyHelper = useDemoCopySource(resolvedSource, locale, sourcePath)
  const visible = !collapsible || expanded
  const text = labels[locale]
  const en = locale === 'en-US'
  const syncText =
    copySource !== undefined
      ? copySource
      : copyHelper.syncValue !== undefined
        ? copyHelper.syncValue
        : !copyHelper.hasCopySource && resolvedSource !== undefined
          ? resolvedSource
          : undefined
  const syncClipboardSource = syncText ?? ''
  const staleResult = result && (result.locale !== locale || (syncClipboardSource && result.source !== syncClipboardSource))
  if (staleResult) setResult(undefined)
  const status = staleResult ? undefined : result?.status
  const needsSourceLoad = visible && source === undefined && typeof loadSource === 'function' && loadedKey !== sourceKey

  useEffect(() => {
    if (!needsSourceLoad || !loadSource) return
    let active = true
    void loadSource()
      .then((textContent) => {
        if (!active) return
        setLoadedSource(textContent)
        setLoadedKey(sourceKey)
      })
      .catch(() => {
        /* ignore transient failure so next toggle retries */
      })
    return () => {
      active = false
    }
  }, [needsSourceLoad, loadSource, sourceKey])

  useSourceLayoutEffect(
    () => () => {
      latestCopy.current = null
    },
    [syncClipboardSource, locale],
  )
  useSourceLayoutEffect(() => {
    if (visible || pendingCollapseTop.current === null) return
    const targetTop = pendingCollapseTop.current
    pendingCollapseTop.current = null
    const currentActionsTop = (actionsRef.current ?? panelRef.current)?.getBoundingClientRect().top
    if (currentActionsTop === undefined) return
    const delta = currentActionsTop - targetTop
    if (Math.abs(delta) <= 0.5) return
    instantScrollBy(findScrollableAncestor(panelRef.current), delta)
  }, [visible])
  useEffect(() => {
    if (!status) return
    if (status === 'manual') {
      manual.current?.focus()
      manual.current?.select()
    } else {
      const timer = setTimeout(() => setResult((current) => (current === result ? undefined : current)), 1000)
      return () => clearTimeout(timer)
    }
  }, [result, status])

  async function resolveClipboardText() {
    if (copySource !== undefined) return copySource
    const fromWorkspace = await copyHelper.load()
    if (fromWorkspace !== undefined) return fromWorkspace
    if (resolvedSource !== undefined) return resolvedSource
    if (loadSource) {
      const fetched = await loadSource()
      setLoadedSource(fetched)
      setLoadedKey(sourceKey)
      return fetched
    }
    return ''
  }

  function writeClipboard(request: symbol, textToCopy: string) {
    navigator.clipboard
      .writeText(textToCopy)
      .then(() => {
        if (latestCopy.current === request) setResult({ source: textToCopy, locale, status: 'copied' })
      })
      .catch(() => {
        if (latestCopy.current !== request) return
        setExpanded(true)
        setResult({ source: textToCopy, locale, status: 'manual' })
      })
  }

  function copy() {
    const request = Symbol()
    latestCopy.current = request
    if (syncText !== undefined) {
      writeClipboard(request, syncText)
      return
    }
    void resolveClipboardText()
      .then((textToCopy) => {
        if (latestCopy.current !== request) return
        writeClipboard(request, textToCopy)
      })
      .catch(() => {
        if (latestCopy.current !== request) return
        setExpanded(true)
        setResult({ source: '', locale, status: 'manual' })
      })
  }
  const toggle = visible ? text.hide : text.source
  const preview = en ? 'Open demo in new tab' : '在新标签页打开示例'
  const localEditor = en ? 'Open demo file in editor' : '在编辑器中打开示例'
  return (
    <div ref={panelRef} className="dsr-panel">
      <div ref={actionsRef} className={visible ? 'dsr-actions dsr-actions--sticky' : 'dsr-actions'}>
        <div className="dsr-action-group">
          {links && (
            <>
              <a className="dsr-action dsr-edit" href={links.edit} target="_blank" rel="noopener">
                {en ? 'Edit online' : '在线编辑'}
              </a>
              <a className="dsr-action" href={links.preview} target="_blank" rel="noopener" aria-label={preview} title={preview}>
                <Icon name="preview" />
              </a>
              {devMode && (
                <button
                  className="dsr-action"
                  type="button"
                  title={localEditor}
                  aria-label={localEditor}
                  onClick={() => void fetch('/__open-in-editor?file=' + encodeURIComponent(links.file.slice(1)))}
                >
                  <Icon name="editor" />
                </button>
              )}
            </>
          )}
        </div>
        <div className="dsr-action-group">
          <span role="status" className={status === 'manual' ? 'dsr-copy-help' : 'dsr-sr-only'}>
            {status ? text[status] : ''}
          </span>
          <button type="button" className="dsr-action" title={text.copy} aria-label={text.copy} onClick={copy}>
            <Icon name={status === 'copied' ? 'copied' : 'copy'} />
          </button>
          {collapsible && (
            <button
              type="button"
              className="dsr-action"
              title={toggle}
              aria-label={toggle}
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => {
                if (expanded && typeof window !== 'undefined') {
                  const panelTop = panelRef.current?.getBoundingClientRect().top
                  const actionsTop = actionsRef.current?.getBoundingClientRect().top
                  if (panelTop !== undefined && actionsTop !== undefined && panelTop < actionsTop - 1) {
                    pendingCollapseTop.current = actionsTop
                  }
                }
                setExpanded(!expanded)
                if (status === 'manual') setResult(undefined)
              }}
            >
              <Icon name={expanded ? 'collapse' : 'expand'} />
            </button>
          )}
        </div>
      </div>
      <div id={id} className="dsr-source-body" hidden={!visible}>
        {visible &&
          (status === 'manual' ? (
            <textarea ref={manual} aria-label={text.copy} value={result?.source ?? syncClipboardSource} readOnly rows={10} dir="ltr" />
          ) : resolvedSource !== undefined ? (
            <HighlightedSource source={resolvedSource} />
          ) : (
            <p className="dsr-copy-help">{en ? 'Loading source…' : '正在加载源码…'}</p>
          ))}
      </div>
    </div>
  )
}

export interface DemoPreviewProps {
  title: string
  children: ReactNode
  source?: string
  copySource?: string
  description?: ReactNode
  locale?: DemoLocale
}

export function DemoPreview({ title, children, source, copySource, description, locale = 'zh-CN' }: DemoPreviewProps) {
  return (
    <section className="dsr-demo">
      <header className="dsr-demo__header">
        <h2>{title}</h2>
        {description && <div>{description}</div>}
      </header>
      <div className="dsr-demo__content">{children}</div>
      {source && <DemoSource source={source} copySource={copySource} locale={locale} collapsible />}
    </section>
  )
}

export { MobilePreview } from './mobile-preview'
export { DocsNavigation, type DocsNavigationProps } from './docs-navigation'
export { DocsSearch, type DocsSearchItem, type DocsSearchProps } from './docs-search'
export { DocsShell, type DocsShellProps } from './docs-shell'
export { loadSource, type SourceData } from '../core/source-data'
export { ReviewSuite, ReviewSlot, ReviewPanel, type ReviewCase, type ReviewPanelRenderContext } from './review'
export {
  defineReviewConfig,
  initialReviewValue,
  parseReviewValue,
  summarizeReviewEvent,
  type ReviewConfig,
  type ReviewField,
  type ReviewFieldKind,
} from '../core/review-state'
export { reviewTopics } from '../core/review-topics'
export { createPlaygroundProject, openPlayground, type PlaygroundLibrary, type PlaygroundSource } from './playground-react'
