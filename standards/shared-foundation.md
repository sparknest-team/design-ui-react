# Shared 工具公共契约（React）

Cedar React 的 `@cedar-design/shared-react` 与 Maple React 的 `@maple-design/shared-react` 保持独立源码与物理隔离构建，不互相跨仓引用，也不引用 Vue 仓库。工具函数运行时行为、泛型签名、类型收窄与边界处理保持一致，仅诊断消息中的品牌前缀区分 Cedar / Maple。

采用细粒度纯函数模块组织（如 `array`、`dom`、`function`、`namespace`、`number`、`object`、`predicates`、`string` 等），由各自 `packages/ui` 在构建期按需内联打包（`bundledDependencies`），不泄漏外部未声明的私有依赖，也不整包转出重型第三方工具库。
