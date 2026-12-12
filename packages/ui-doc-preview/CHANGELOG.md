# @sparknest/ui-doc-preview-react

## 0.5.0

### Minor Changes

- [#17](https://github.com/sparknest-team/design-ui-react/pull/17) [`c2ce01e`](https://github.com/sparknest-team/design-ui-react/commit/c2ce01e9fa394c54e9ef251e7b82f313ca096124) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Add automatic global-first network probing with CN mirror fallback and manual CDN source switching in `DemoWorkspace`, support local `es/` package serving in Vite dev sandboxes for unpublished UI packages, fix WHATWG Import Map trailing-slash prefix/subpath/style mappings and stuck compiling states, and remove obsolete `ui-playground` boundary rules.

## 0.4.1

### Patch Changes

- [#15](https://github.com/sparknest-team/design-ui-react/pull/15) [`329cd50`](https://github.com/sparknest-team/design-ui-react/commit/329cd50334dc82cc04bd12c1cd15c92afcd56596) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Add class-scoped `ds-md-*` Markdown typography styles (`ds-md-heading`, `ds-md-h1`..`ds-md-h4`, `ds-md-table`, `ds-md-code`, `ds-md-pre`, `ds-md-link`) aligned with Vue `ui-doc-preview`, apply `ds-md-heading ds-md-h1` to SSG prerendered titles, and refine playground toast/version labels.

## 0.4.0

### Minor Changes

- [#13](https://github.com/sparknest-team/design-ui-react/pull/13) [`2ae7bc8`](https://github.com/sparknest-team/design-ui-react/commit/2ae7bc8741a41939786f628ee040a992c8334d8a) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Upgrade React `DemoWorkspace` to the unified lightweight playground with UI/React/TypeScript version matrix, Prism syntax-highlighted editor with line numbers, debounced auto-run, native `importmap` + isolated `srcdoc` iframe sandbox, and shareable URL hash state.

## 0.3.2

### Patch Changes

- [#11](https://github.com/sparknest-team/design-ui-react/pull/11) [`a706ed8`](https://github.com/sparknest-team/design-ui-react/commit/a706ed81791fbf6f170d17b62540c60ac4f1dd8b) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Add SSR coverage for lazy `DemoSource` `loadSource` loading state and republish package tarball.

## 0.3.1

### Patch Changes

- [#9](https://github.com/sparknest-team/design-ui-react/pull/9) [`649e9bf`](https://github.com/sparknest-team/design-ui-react/commit/649e9bf79b41a6264c9122f9040d1c4c60d4b3d7) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Preserve synchronous `navigator.clipboard.writeText` invocation in `DemoSource` when source text is already available synchronously, ensuring browser user-gesture compatibility and deterministic copy race handling.

## 0.3.0

### Minor Changes

- [#7](https://github.com/sparknest-team/design-ui-react/pull/7) [`72387c5`](https://github.com/sparknest-team/design-ui-react/commit/72387c5657535d3898e4e1ec481aaeaa97cab2ec) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Add lazy demo source loading and built-in SSG route pre-rendering to `@sparknest/ui-doc-preview-react`:
  - Support lazy `() => Promise<string>` loaders in `DemoWorkspace` (`files` / `copyFiles`) and `DemoSource` (`loadSource`), removing eager multi-megabyte raw source maps from docs entry chunks.
  - Enhance `localizedDocsPages` and `emitLocalizedRouteHtml` with `siteTitle`, `prerender` (enabled by default), and `renderStaticPageHtml` so every static localized route HTML includes SEO `<title>`, `<meta name="description">`, and semantic pre-rendered HTML inside `<div id="root">`.

## 0.2.0

### Minor Changes

- [#4](https://github.com/sparknest-team/design-ui-react/pull/4) [`9325145`](https://github.com/sparknest-team/design-ui-react/commit/932514525c432c33249671cd58eb2740b425b09a) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Align React tooling architecture with the shared design-ui core/adapter structure:
  - Add `src/core/vite-docs.mjs` (including `localizedDocsPages` and `emitLocalizedRouteHtml`), `src/core/source-data.ts`, and unified `--site-*` CSS tokens in `src/core/style.css`.
  - Add `DocsSearch` (`⌘K` documentation search modal) and `DocsShell` (accessible `#main-content` skip link landmark) to `@sparknest/ui-doc-preview-react`.
  - Support configurable `target` and `minify` options in `@sparknest/ui-build-react`'s `buildLibrary`.
