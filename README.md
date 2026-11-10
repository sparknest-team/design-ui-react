# Design UI React

Cedar React 和 Maple React 的独立支持工具。仓库与 Vue 的 design-ui 分开维护，不依赖 Vue、Vue CSS 或 Vue token 契约。

| 目录 | 包名 | 职责 |
| --- | --- | --- |
| packages/ui-build | @sparknest/ui-build-react | React 库 JS、声明、全量及组件 Less 构建 |
| packages/ui-doc-preview | @sparknest/ui-doc-preview-react | React 文档示例容器和显式 CSS |
| packages/ui-icons | @sparknest/ui-icons-react | 静态 SVG 生成 React 图标源码 |
| packages/theme-contract | @sparknest/theme-contract-react | React 主题 token 校验及 CSS 变量输出 |

根私有包为 `@sparknest/design-system-react`。框架后缀适用于所有第一方包，scope 保持 `@sparknest`。

```sh
pnpm install
pnpm check
```

本地两个 React 组件库通过 pnpm overrides 链接此仓库；公开包依赖使用 semver，发布时先发布工具。当前尚未发布 npm。品牌的构建清单、token 值与 CSS 留在各 React 仓库，本仓库只提供 React 工具。Vue 与 React 可以独立演进和发布。

包目录规则和全量清单另见 [包目录与框架边界](../design-ui/standards/package-layout.md)；该文档链接仅作说明，不构成构建依赖。
