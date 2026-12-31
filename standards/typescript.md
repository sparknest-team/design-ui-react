# TypeScript（React）

- Cedar React 和 Maple React 的组件以组件本身和 `<Component>Props` 为主要命名导出；通过 `forwardRef` / `ref` 暴露公开命令式句柄时，同时导出对应的 `<Component>Instance`。回调函数、泛型组件（如 `Select<T>`、`Table<T>`）和实例方法签名必须支持调用方自动类型推断。
- **单属性类型一律使用 TypeScript 标准属性索引（`XxxProps['propName']`）**：凡仅服务于单个组件单个 Prop 的字面量联合类型、回调函数、异步守卫（`before*`）、谓词（`is*` / `filter*`）、地址解析器（`resolveUrl`）或格式化函数（`formatter` / `parser`），**一律直接内联定义在 `<Component>Props` 中，禁止单独导出顶层命名类型**（如禁止导出 `UploadIsImage`、`DrawerBeforeClose`、`SliderTooltipFormatter`）；调用方与文档统一通过 `UploadProps['isImage']`、`SwitchProps['size']`、`NonNullable<ImageProps['resolveUrl']>` 取型。仅业务侧需要独立构造的数据模型/列表项（如 `TableColumnData`、`UploadFileItem`、`TreeNodeData`、`SelectOptionData`、`FormFieldRule`）、无对应组件 `Props` 的命令式调用配置（如 `DialogConfig`、`ImagePreviewOptions`）以及跨多组件共享的设计原语/契约（如 `ComponentSize`、`SemanticStatus`、`Orientation`、`SurfaceVariant`、`FormBeforeFieldCommit`）提供独立命名导出。
- 中英文组件 API 文档使用与 `## CSS Variables` 同级的 `## Types` 章节，首个 TypeScript 代码块从包根或子路径导入真实公开的组件、`type <Component>Props` 和适用的 `type <Component>Instance`。
- React 三仓统一使用 TS7 `tsc --noEmit` 检查源码、测试与文档示例 TSX，并使用独立的 `tsconfig.release.json` 从公开源码生成 `.d.ts` / `.d.cts` 声明，在工作区外真实 tarball 消费工程中二次执行 `tsc --noEmit` 验收。
- 纯类型导入统一使用 `import type`；与运行时组件一同导入时使用内联 `type` 修饰符。
- React Context 统一通过显式泛型 `createContext<T>(defaultValue)` 封装类型安全的自定义消费 Hook。
- 跨组件公共联合类型只在共享契约模块中定义一次，单个组件不得私自复制同名异构枚举。
