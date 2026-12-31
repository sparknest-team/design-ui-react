# @sparknest/design-tokens-react

## 1.2.1

### Patch Changes

- [#39](https://github.com/sparknest-team/design-ui-react/pull/39) [`58b2d83`](https://github.com/sparknest-team/design-ui-react/commit/58b2d83ce6273015df720bb78df3bebac6d93a3d) Thanks [@sparknest-team](https://github.com/sparknest-team)! - fix(design-tokens): align `fromSeed` token emission with canonical DTCG variables and sync full 16-option MCP seed schema

## 1.2.0

### Minor Changes

- [#36](https://github.com/sparknest-team/design-ui-react/pull/36) [`329ca84`](https://github.com/sparknest-team/design-ui-react/commit/329ca844dac0bb3cc330068ac0a042353614948d) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Remove legacy pseudo-semantic `--{p}-color-*` aliases (`color-bg-*`, `color-text-*`, `color-fill-*`, `color-border-*`, `color-body`, `color-disabled`, `color-primary/info/success/warning/danger`) in favor of canonical `--{p}-sys-color-*` semantic tokens, enforce property-before-state suffix ordering and zero-abbreviation rules across all DTCG tiers, add W3C DTCG `$description` metadata (emitted as CSS comments in `system.less`), and tighten `validator.mjs` governance gates.

## 1.1.4

### Patch Changes

- [#34](https://github.com/sparknest-team/design-ui-react/pull/34) [`3c8f21c`](https://github.com/sparknest-team/design-ui-react/commit/3c8f21c07c9e7f39b99168a53d196966bb09390c) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Align cell, checkbox, collapse, list, and badge DTCG component tokens, enforce private `_components` and helper theme override checks, and add sticky demo source action bars with collapse scroll anchoring in `ui-doc-preview`.

## 1.1.3

No changes in this release.

## 1.1.2

### Patch Changes

- [#30](https://github.com/sparknest-team/design-ui-react/pull/30) [`82e06ae`](https://github.com/sparknest-team/design-ui-react/commit/82e06aee112a54ec3f7628e2dddf5df66a521701) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Normalize `bin` script path in package manifest.

## 1.1.1

No changes in this release.

## 1.1.0

### Minor Changes

- [#24](https://github.com/sparknest-team/design-ui-react/pull/24) [`1ea2d7d`](https://github.com/sparknest-team/design-ui-react/commit/1ea2d7d7a7096145bcc432306bd3bc9dd5d7d55f) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Add W3C DTCG 2025.10 design token source of truth, OKLCH `Themes.fromSeed()` auto-contrast engine, 104-component anatomical archetypes, and Theme Studio.

- [#25](https://github.com/sparknest-team/design-ui-react/pull/25) [`bc5f07d`](https://github.com/sparknest-team/design-ui-react/commit/bc5f07d0cfe0fc5b958e3b6507e19efa3e7bcbce) Thanks [@sparknest-team](https://github.com/sparknest-team)! - Enforce strict zero-abbreviation CSS variable naming across DTCG component tokens and internal registers (`-background-color`, `-border-radius`, `-padding-horizontal`/`-padding-vertical`, property-suffix ordering, full-word internal registers), merge duplicate cross-platform `menu`/`image` tokens, and add automated naming governance gates to `validator.mjs`.
