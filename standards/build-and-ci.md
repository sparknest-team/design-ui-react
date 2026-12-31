# 构建与 CI 公共契约（React）

Cedar React 与 Maple React 的库构建均使用 `@sparknest/ui-build-react`，文档示例容器与检索 MCP 分别由 `@sparknest/ui-doc-preview-react` 与 `@sparknest/docs-mcp-react` 提供。单测通过和源码打包体积通过，不能替代真实发布产物的消费验收。

## 构建环境与产物边界

- 两端 CLI 进入库编译时固定 `NODE_ENV=production`，模块输出到 `es/`（同时产出 ESM `.js` + `.d.ts` 与 CommonJS `.cjs` + `.d.cts`），全量与按需组件样式由 Less 编译为标准 CSS。
- 发布声明使用独立的 `packages/ui/tsconfig.release.json`，仅从公开源码生成类型声明，确保外部消费者无需工作区别名或测试全局类型即可通过 `tsc --noEmit`。
- `.less` 与 `.css` 样式源必须通过各自仓库的 `pnpm sync:styles` 从对应桌面/移动上游同步，并通过 `pnpm check:styles`（`style-source-check.mjs`）校验零手改漂移。
- 客户端交互组件与需要 React Context / Hooks 的入口按规范保留 `"use client"` 指令，保证 Next.js App Router 等 RSC 环境可直接按需导入。

## CI 工具链与全量门禁

- `design-ui-react`、`cedar-design-web-react`、`maple-design-mobile-react` 物理隔离构建与 CI，**禁止在构建脚本、测试或运行时跨仓库读取 Vue 侧文件**。
- `pnpm check:packages`（`package-boundary-check.mjs`）基于 TS7 原生语法树扫描全部 `package.json` 与源码真实导入：
  1. 拒绝任何跨框架依赖或引用；
  2. 强制所有第一方包名以 `-react` 结尾（框架中立底层 SDK 如 `@sparknest/map-core` 显式白名单）；
  3. 强制组件内部源码只能依赖 `locale/runtime` 与 `locale/defaults/*`，严禁反向导入 `locale` 汇总桶或整份语言包。
- `pnpm check:component-bundle`（`component-bundle-check.mjs`）逐个打包公开组件入口，确保单组件按需构建绝不泄漏非默认语言包或无关重型依赖，并验证真实消费者通过 `@*-design/ui-react/locale/<lang>` 子路径按需打包。
- 两端 CI 统一执行根 `pnpm quality`，完整覆盖：
  1. `pnpm lint:check`（Oxlint `--max-warnings 0`）
  2. `pnpm check:packages` 与 `pnpm check:publish-metadata`
  3. `pnpm check:styles` 与 `pnpm check:docs-structure`（含双语样式与原子化指南对齐校验 `style-guide-parity-check.mjs`）
  4. `pnpm build:lib` 与 `pnpm check:component-bundle`
  5. `pnpm typecheck`、`pnpm test`（Vitest）及 UnoCSS/Tailwind 预设测试
  6. `pnpm build:doc`、`pnpm build:addons` 与 `pnpm package:check`（在工作区外解包真实 tarball，完成外部消费者 `tsc`、SSR `renderToString` 与 Vite 生产构建验收）。
