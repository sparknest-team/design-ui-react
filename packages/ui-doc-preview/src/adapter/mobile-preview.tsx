import { useState, useSyncExternalStore, type ReactNode } from 'react'

const wideViewport = '(min-width: 1151px)'

function subscribeToViewport(onChange: () => void) {
  if (window.parent !== window) return () => {}
  const media = window.matchMedia(wideViewport)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function hasWideViewport() {
  return window.parent === window && window.matchMedia(wideViewport).matches
}

function prefersPreview(key: string) {
  try {
    return localStorage.getItem(key) !== 'outline'
  } catch {
    return true
  }
}

interface MobilePreviewProps {
  src: string
  locale: 'zh-CN' | 'en-US'
  preferenceKey: string
  children: ReactNode
}

export function MobilePreview({ src, locale, preferenceKey, children }: MobilePreviewProps) {
  const available = useSyncExternalStore(subscribeToViewport, hasWideViewport, () => false)
  const [panel, setPanel] = useState<{ key: string; preview: boolean; loaded: boolean }>()
  if (available && panel?.key !== preferenceKey) {
    const preview = prefersPreview(preferenceKey)
    setPanel({ key: preferenceKey, preview, loaded: Boolean(panel?.loaded || preview) })
  }
  if (!available || !panel || panel.key !== preferenceKey) return null
  const { preview, loaded } = panel
  const title = locale === 'en-US' ? 'Mobile preview' : '手机预览'
  const outline = locale === 'en-US' ? 'On this page' : '本页目录'
  function select(value: boolean) {
    setPanel({ key: preferenceKey, preview: value, loaded: loaded || value })
    try {
      localStorage.setItem(preferenceKey, value ? 'preview' : 'outline')
    } catch {
      /* optional storage */
    }
  }
  return (
    <aside className="doc-mobile-preview">
      <div className="doc-mobile-preview-controls" role="group" aria-label={title}>
        <button type="button" aria-pressed={preview} onClick={() => select(true)}>
          {title}
        </button>
        <button type="button" aria-pressed={!preview} onClick={() => select(false)}>
          {outline}
        </button>
      </div>
      {loaded && <iframe hidden={!preview} src={src} title={title} />}
      <div hidden={preview}>{children}</div>
    </aside>
  )
}
