# 跨端契约

共享组件的逻辑 Props、状态通知回调、内容渲染节点、状态/尺寸/方向枚举和 CSS Token 后缀在四库（Cedar Vue/React、Maple Vue/React）默认一致；仅保留明确的桌面/移动专属交互边界以及 React 与 Vue 的标准框架语法映射（`value + defaultValue + onChange` 对应 `v-model + defaultValue`，`ReactNode` 属性对应具名插槽，`ref` 对应 `expose`）。

允许差异：默认尺寸档位、触控热区目标、hover 行为、safe-area、移动端虚拟键盘、桌面专属快捷键、移动端手势与弹层呈现（如 `Popup` vs 下拉浮层）。
禁止差异：同名 Prop 表达不同业务含义、将异步拦截守卫 `beforeXxx` 与纯事后通知 `onXxx` 混用、位置索引基准不一致（除 `Pagination` 页码从 `1` 开始外一律 `0-based index`）、或同一 Token 后缀表达不同 CSS 属性。

每次新增或修改公共 API、指南文档与示例时，必须四库双语同步评估并运行跨四库一致性校验（`scripts/check-four-repo-alignment.mjs`）与各仓 `pnpm quality` 门禁。
