# 组件结构（React）

公开组件必须具有入口（`index.ts`）、Props 类型（`XxxProps`）、必要的实例引用类型（`XxxInstance`）、双语文档、双语可运行示例和行为测试。子组件可与父组件共用文档，但必须在测试中覆盖。内部私有模块放置于 `_components` / `_hooks` / `_utils`，不导出为公开入口。

组件分类：`public`、`subcomponent`、`internal`、`utility`。构建配置 `ui-build.config.mjs` 显式区分 `components` 与 `modules`，禁止仅因目录存在 `index.ts` 就将工具模块误发布为带样式的 UI 组件。

公开入口至少导出：组件命名导出与默认导出、`type XxxProps`（及有公开命令式句柄时的 `type XxxInstance`），并在 `packages/resolver` 中同步自动按需解析表。

组件实现、内部控件和命令式服务不得反向依赖组件库根入口（`src/index.ts`）或 `locale` 汇总入口。类型从独立 `props.ts` / `types.ts` 使用 `import type` 引入；命令式服务直接引用内部实现模块。

递归组件通过自身递归或 `children` / 渲染属性组合实现，避免“渲染器 → 分支组件 → 渲染器”的模块循环依赖。Cedar 独有桌面组件（如 `Scheduler`、`Split`、`Drawer`）与 Maple 独有移动组件（如 `ActionSheet`、`FloatingPanel`、`NumberKeyboard`、`TabBar`）各自遵守相同原则，不为形式对齐添加无对应端需求的空壳组件。

`shared` 的显式导出与细粒度纯函数边界遵守 [Shared 工具公共契约](./shared-foundation.md)。

## API 文档标题

Cedar React（`API.{zh-CN,en-US}.md` + `EXAMPLES.{zh-CN,en-US}.md`）与 Maple React（`docs/{api,examples}.{zh-CN,en-US}.md`）的中英文组件页面使用与 Vue 侧严格对齐的技术标题层级。API 入口为 `## API`，分类统一使用三级标题，包含 PascalCase 组件名，不加尖括号、反引号或前缀：

```markdown
## API

### Button Props

### Button Methods

### ButtonGroup Props

## Types

## CSS Variables
```

- 每页只有一个 `## API`。在 React 中，回调函数（如 `onChange`、`onClose`）与自定义渲染节点（`ReactNode` / 渲染函数）统一按 React 习惯归入 `<Component> Props` 表（或独立说明回调签名），命令式服务配置使用 `Xxx Options`，`ref` 暴露的实例方法统一使用 `### <Component> Methods`。
- 仅展示实际提供的分类，不增加空章节；共享成员在每个实际组件的表格中完整展示，不使用 `Common Props`。
- 业务需独立构造的数据模型（如 `TableColumnData`、`TreeNodeData`、`UploadFileItem`）归入与 `## API` 平级的唯一 `## Types` 章节；单属性类型遵循 `XxxProps['propName']` 标准属性索引原则，不单独拆出冗余顶层类型名。
- 样式变量在中英文页面均只使用一个 `## CSS Variables` 入口，与 `## API`、`## Types` 平级。
