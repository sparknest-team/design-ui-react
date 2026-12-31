# Design UI React

重写架构见[React 三仓架构设计](architecture/repository-design.md)。

Cedar React 和 Maple React 的独立支持工具。仓库与 Vue 的 design-ui 分开维护，不依赖 Vue、Vue CSS 或 Vue token 契约。

| 目录 | 包名 | 职责 |
| --- | --- | --- |
| packages/docs-mcp | @sparknest/docs-mcp-react | 本地 React 文档与示例检索 MCP 服务 |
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

跨端组件与工程规范见本仓库 [共享规范索引](standards/README.md) 及 [包目录与框架边界](standards/package-layout.md)（与 `design-ui/standards` 同构对齐）。

## Query React documentation with MCP

In this repository, run `pnpm install`. In the Cedar or Maple React repository, run `pnpm build:doc`.

Add a local stdio server to the MCP client. Use absolute paths and supply that library's built docs directory as an argument.

```json
{
  "mcpServers": {
    "cedar-react": {
      "command": "node",
      "args": [
        "/path/to/design-ui-react/packages/docs-mcp/src/server.mjs",
        "/path/to/cedar-design-web-react/packages/ui/dist"
      ]
    }
  }
}
```

Keep a copy of each build you want to query. Add its directory to the same argument list. Each server reads builds of one package. Add a separate server for Maple using the Maple React docs directory.

Call `list_versions`, then pass an exact `version` and, for English, `locale: "en-US"`. Use `search_components` to find an ID, `get_component` to read the API and example links, and `get_demo` to read the TSX at one of those links.

Use `search_practices` and `get_practice` for business scenarios and their complete examples when the selected build includes them.

Run `pnpm --filter @sparknest/docs-mcp-react test` to check the local server.
