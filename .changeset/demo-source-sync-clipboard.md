---
"@sparknest/ui-doc-preview-react": patch
---

Preserve synchronous `navigator.clipboard.writeText` invocation in `DemoSource` when source text is already available synchronously, ensuring browser user-gesture compatibility and deterministic copy race handling.
