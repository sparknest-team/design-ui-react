---
"@sparknest/ui-doc-preview-react": minor
---

Add lazy demo source loading and built-in SSG route pre-rendering to `@sparknest/ui-doc-preview-react`:
- Support lazy `() => Promise<string>` loaders in `DemoWorkspace` (`files` / `copyFiles`) and `DemoSource` (`loadSource`), removing eager multi-megabyte raw source maps from docs entry chunks.
- Enhance `localizedDocsPages` and `emitLocalizedRouteHtml` with `siteTitle`, `prerender` (enabled by default), and `renderStaticPageHtml` so every static localized route HTML includes SEO `<title>`, `<meta name="description">`, and semantic pre-rendered HTML inside `<div id="root">`.
