import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export function DocsNavigation({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const viewport = window.matchMedia('(max-width: 960px)')
    const close = () => setOpen(false)
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close()
    }
    viewport.addEventListener('change', close)
    document.addEventListener('pointerdown', outside)
    return () => {
      viewport.removeEventListener('change', close)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])
  return (
    <div
      className="dsr-navigation"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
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
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d={open ? 'M4 4l12 12M16 4L4 16' : 'M2 4h16M2 10h16M2 16h16'} />
        </svg>
      </button>
      <nav
        id={id}
        className={className}
        aria-label={label}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) setOpen(false)
        }}
      >
        {children}
      </nav>
    </div>
  )
}
