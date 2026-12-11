import type { ReactNode } from 'react'

export interface DocsShellProps {
  locale?: 'zh-CN' | 'en-US'
  header?: ReactNode
  sidebar?: ReactNode
  aside?: ReactNode
  className?: string
  bodyClassName?: string
  mainClassName?: string
  children: ReactNode
}

export function DocsShell({
  locale = 'zh-CN',
  header,
  sidebar,
  aside,
  className,
  bodyClassName,
  mainClassName,
  children,
}: DocsShellProps) {
  const skipLabel = locale === 'en-US' ? 'Skip to main content' : '跳至主要内容'
  return (
    <div className={className ? `ds-shell ${className}` : 'ds-shell'}>
      <a href="#main-content" className="ds-skip-link">
        {skipLabel}
      </a>
      {header}
      <div className={bodyClassName}>
        {sidebar}
        <main id="main-content" tabIndex={-1} className={mainClassName ?? 'ds-main'}>
          {children}
        </main>
        {aside}
      </div>
    </div>
  )
}
