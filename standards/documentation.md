# 文档（React）

公开组件文档至少包含：组件定位与使用场景、双语可运行示例、Props（含回调与自定义渲染节点说明）、Methods（若有 `ref` 实例方法）、Types（公开导入类型与独立数据模型）、CSS Variables 以及键盘与无障碍说明。

所有公共 API、指南专题与业务实践变更必须**同一批次同步中英文（`zh-CN` + `en-US`）**，严禁单语种更新或留下空壳章节。生成的长 API / Token 表格必须在自身滚动容器内横向滚动，不得撑破页面布局。

## 站点路由与双语示例架构

- 统一语言标识为 `zh-CN` 与 `en-US`，URL 路径决定当前激活语言，切换语言保留当前所在指南或组件路由，并同步更新预览区组件的语言上下文。
- 组件文档物理路径：
  - Cedar React：`packages/ui/src/<comp>/{API,EXAMPLES}.{zh-CN,en-US}.md` + `__demos__/*.{zh-CN,en-US}.tsx`
  - Maple React：`packages/ui/src/<comp>/docs/{api,examples}.{zh-CN,en-US}.md` + `example/demos/*.{zh-CN,en-US}.tsx`
- 通用指南与样式/原子化专题物理路径：
  - 通用指南：`packages/ui/docs/<topic>/guide.{zh-CN,en-US}.md`（Maple React 含 `packages/ui/docs/{quickstart,import-on-demand,platform,i18n,themes,guides}/*`）
  - 样式与原子化 7 大专题（`utilities` / `color` / `atomic-css` / `atomic-usage` / `palette` / `typography` / `elevation`）：`packages/ui/docs/style-topics/<topic>.{zh-CN,en-US}.md`，其 `## / ###` 章节大纲与代码块数量必须与 Vue 侧 1:1 同构，由 `scripts/quality/style-guide-parity-check.mjs` 自动门禁校验。
- **Demo 单一来源**：文档卡片实时渲染的 React 组件与 `<DemoSource>` 展示的可复制代码直接来自同一个 `.tsx` 示例文件（`?raw` 导入），保证用户复制出的源码与实际运行、类型检查的代码 100% 一致。

## 完整双语 API、Types 与 CSS Variables 规范

- 英文 API 页面必须完整翻译属性说明、类型约束、默认值与边界行为，严禁在英文页残留中文段落（由 `check-doc-direction.mjs` 与 `docs-structure-check.mjs` 检查）。
- `## Types` 与 `## API`、`## CSS Variables` 平级：首段代码块展示从包根或组件子路径导入组件、`type <Component>Props`、`type <Component>Instance` 及独立数据模型；单属性回调/联合类型统一示范 `XxxProps['propName']` 索引写法。
- `## CSS Variables` 完整列出该组件对外公开的 `--{c|mp}-*` 变量、默认值与定制作用域说明（包括 Portal 浮层的 DOM 作用域与 `ThemeProvider` 继承边界），绝不将 `--{c|mp}-internal-*` 内部私有寄存器暴露为公共 API。
