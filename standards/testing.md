# 测试（React）

快照（Snapshot）只能作为结构辅助，不得作为交互组件的唯一测试手段。

基于 Vitest + `@testing-library/react` 的最低测试矩阵：

1. 默认渲染与关键 Props 分支。
2. 通知回调（`onChange`、`onOpenChange`、`onClose` 等）触发次数、时机与参数签名。
3. 受控 `value` / `open` 更新与非受控 `defaultValue` / `defaultOpen` 独立演进（含受控拒绝更新时不越权篡改状态）。
4. `disabled`、`readOnly`、`loading` 及 `before*` 异步守卫等待期间阻止重复触发并暴露 `aria-busy`。
5. 键盘操作（Enter / Space / Escape / Arrow / Home / End / Tab）与焦点环行为。
6. 关键 ARIA 角色与状态属性（`role`、`aria-expanded`、`aria-controls`、`aria-checked`、`aria-invalid` 等）。
7. `ConfigProvider` / `LocaleProvider` / `ThemeProvider` / `Form` 上下文继承与局部覆盖（含按需子路径语言包与 `dir="rtl"`）。
8. 异步守卫钩子（`beforeClose`、`beforeChange`、`beforeRemove` 等）的 `resolve` / `reject` / `false` 行为，以及 `resolveUrl` 动态地址解析与过期重试。
9. Portal 浮层挂载、卸载清理与关闭后触发器焦点恢复。
10. 公开 `<Component>Props`、`<Component>Instance` 与 `XxxProps['propName']` 类型导出契约测试。

覆盖率作为持续质量门禁，新增核心交互与边界分支必须显式覆盖（新增代码行覆盖率目标不低于 80%）。
