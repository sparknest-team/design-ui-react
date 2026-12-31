# @sparknest/ui-build-react

## 1.2.1

No changes in this release.

## 1.2.0

No changes in this release.

## 1.1.4

No changes in this release.

## 1.1.3

No changes in this release.

## 1.1.2

No changes in this release.

## 1.1.1

No changes in this release.

## 1.1.0

No changes in this release.

## 0.5.2

No changes in this release.

## 0.5.1

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.1

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.2

No changes in this release.

## 0.3.1

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

### Minor Changes

- [#4](https://github.com/sparknest-team/design-ui-react/pull/4) [`9325145`](https://github.com/sparknest-team/design-ui-react/commit/932514525c432c33249671cd58eb2740b425b09a) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Align React tooling architecture with the shared design-ui core/adapter structure:
  - Add `src/core/vite-docs.mjs` (including `localizedDocsPages` and `emitLocalizedRouteHtml`), `src/core/source-data.ts`, and unified `--site-*` CSS tokens in `src/core/style.css`.
  - Add `DocsSearch` (`⌘K` documentation search modal) and `DocsShell` (accessible `#main-content` skip link landmark) to `@sparknest/ui-doc-preview-react`.
  - Support configurable `target` and `minify` options in `@sparknest/ui-build-react`'s `buildLibrary`.
