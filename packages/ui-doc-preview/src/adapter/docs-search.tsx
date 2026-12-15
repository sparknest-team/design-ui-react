import { useEffect, useMemo, useRef, useState } from 'react'

export interface DocsSearchItem {
  path: string
  title: string
  lang?: string
  category?: string
  excerpt?: string
}

export interface DocsSearchProps {
  items?: DocsSearchItem[]
  searchIndexUrl?: string
  locale?: 'zh-CN' | 'en-US'
  onSelect?: (item: DocsSearchItem) => void
  resolveHref?: (item: DocsSearchItem) => string
  placeholder?: string
  className?: string
}

export function DocsSearch({
  items = [],
  searchIndexUrl,
  locale = 'zh-CN',
  onSelect,
  resolveHref,
  placeholder,
  className,
}: DocsSearchProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [fetched, setFetched] = useState<DocsSearchItem[]>([])
  const [loadedUrl, setLoadedUrl] = useState('')
  const [failedUrl, setFailedUrl] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const en = locale === 'en-US'

  const canSearch = items.length > 0 || Boolean(searchIndexUrl)
  const activeItems = items.length > 0 ? items : fetched
  const shouldFetch = open && Boolean(searchIndexUrl) && items.length === 0 && loadedUrl !== searchIndexUrl && failedUrl !== searchIndexUrl
  const loading = shouldFetch

  useEffect(() => {
    if (!canSearch) return
    const onKeydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((current) => {
          const next = !current
          if (next) setFailedUrl('')
          return next
        })
      } else if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeydown)
    return () => document.removeEventListener('keydown', onKeydown)
  }, [canSearch])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    if (!shouldFetch || !searchIndexUrl) return
    let cancelled = false
    void fetch(searchIndexUrl)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled) return
        if (Array.isArray(data)) {
          setFetched(data as DocsSearchItem[])
          setLoadedUrl(searchIndexUrl)
        } else {
          setFailedUrl(searchIndexUrl)
        }
      })
      .catch(() => {
        if (!cancelled) setFailedUrl(searchIndexUrl)
      })
    return () => {
      cancelled = true
    }
  }, [open, shouldFetch, searchIndexUrl])

  const results = useMemo(() => {
    const scoped = activeItems.filter((item) => !item.lang || item.lang === locale)
    const term = query.trim().toLowerCase()
    if (!term) return scoped.slice(0, 12)
    return scoped
      .filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          item.path.toLowerCase().includes(term) ||
          (item.category ?? '').toLowerCase().includes(term) ||
          (item.excerpt ?? '').toLowerCase().includes(term),
      )
      .slice(0, 20)
  }, [activeItems, locale, query])

  if (!canSearch) return null

  const label = en ? 'Search' : '搜索'
  const inputPlaceholder = placeholder ?? (en ? 'Search documentation…' : '搜索文档…')

  return (
    <>
      <button
        type="button"
        className={className ? `ds-search-trigger ${className}` : 'ds-search-trigger'}
        aria-label={label}
        title={label}
        onClick={() => {
          setFailedUrl('')
          setOpen(true)
        }}
      >
        <svg
          className="ds-search-trigger__icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="ds-search-trigger__label">{label}</span>
        <kbd className="ds-search-trigger__kbd">⌘K</kbd>
      </button>
      {open && (
        <div
          className="ds-search-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          <div className="ds-search-modal" role="dialog" aria-modal="true" aria-label={label}>
            <input
              ref={inputRef}
              type="search"
              className="ds-search-input"
              value={query}
              placeholder={inputPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="ds-search-results">
              {results.map((item) => {
                const href = resolveHref ? resolveHref(item) : item.path
                return (
                  <a
                    key={item.path}
                    href={href}
                    className="ds-search-hit"
                    onClick={(event) => {
                      if (onSelect) {
                        event.preventDefault()
                        onSelect(item)
                      }
                      setOpen(false)
                    }}
                  >
                    <div className="ds-search-hit__title">{item.title}</div>
                    <div className="ds-search-hit__excerpt">
                      {item.category ? `${item.category} · ${item.path}` : item.excerpt || item.path}
                    </div>
                  </a>
                )
              })}
              {loading && !results.length && (
                <p className="dsr-copy-help">{en ? 'Loading search index…' : '正在加载搜索索引…'}</p>
              )}
              {!loading && !results.length && (
                <p className="dsr-copy-help">{en ? 'No results found.' : '未找到匹配结果。'}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
