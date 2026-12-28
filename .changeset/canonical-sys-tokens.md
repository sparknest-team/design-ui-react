---
'@sparknest/design-tokens-react': minor
'@sparknest/theme-contract-react': minor
---

Remove legacy pseudo-semantic `--{p}-color-*` aliases (`color-bg-*`, `color-text-*`, `color-fill-*`, `color-border-*`, `color-body`, `color-disabled`, `color-primary/info/success/warning/danger`) in favor of canonical `--{p}-sys-color-*` semantic tokens, enforce property-before-state suffix ordering and zero-abbreviation rules across all DTCG tiers, add W3C DTCG `$description` metadata (emitted as CSS comments in `system.less`), and tighten `validator.mjs` governance gates.
