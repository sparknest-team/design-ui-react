import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export interface DocsNavigationProps {
  label: string
  className?: string
  sidebar?: ReactNode
  extras?: ReactNode
  children: ReactNode
}

export function DocsNavigation({
  label,
  className,
  sidebar,
  extras,
  children,
}: DocsNavigationProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const viewport = window.matchMedia('(max-width: 960px)')
    const close = () => setOpen(false)
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close()
    }
    viewport.addEventListener('change', close)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.body.style.overflow = previousOverflow
      viewport.removeEventListener('change', close)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])
  return (
    <div
      className="dsr-navigation"
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          button.current?.focus()
        }
      }}
    >
      <button
        type="button"
        className="dsr-navigation-toggle"
        ref={button}
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d={open ? 'M4 4l12 12M16 4L4 16' : 'M2.5 5h15M2.5 10h15M2.5 15h15'} />
        </svg>
      </button>
      {open && (
        <div
          className="dsr-navigation-backdrop"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}
      <div
        className={open ? 'dsr-navigation-drawer dsr-navigation-drawer--open' : 'dsr-navigation-drawer'}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) setOpen(false)
        }}
      >
        <nav id={id} className={className} aria-label={label}>
          {children}
        </nav>
        {open && sidebar && <div className="dsr-navigation-sidebar">{sidebar}</div>}
        {open && extras && <div className="dsr-navigation-extras">{extras}</div>}
      </div>
    </div>
  )
}
