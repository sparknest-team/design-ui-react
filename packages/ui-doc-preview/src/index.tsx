import type { ReactNode } from 'react'
export interface DemoPreviewProps { title: string; children: ReactNode; source?: string; description?: ReactNode }
export function DemoPreview({ title, children, source, description }: DemoPreviewProps) {
 return <section className="dsr-demo"><header className="dsr-demo__header"><h2>{title}</h2>{description && <div>{description}</div>}</header><div className="dsr-demo__content">{children}</div>{source && <details className="dsr-demo__source"><summary>查看源码 / Source</summary><pre><code>{source}</code></pre></details>}</section>
}
