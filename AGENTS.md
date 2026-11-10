# Design UI React

仅服务 React 的独立工具仓库。目录与 design-ui 对应，但禁止依赖、导入或运行 Vue 仓库源码、CSS、token、构建器、preset 或文档预览组件。所有第一方包（包含私有包）必须使用 -react 后缀，packages 下目录只使用职责名。

发布前运行 pnpm check。Cedar React 与 Maple React 可以使用这里的 React 工具。品牌 token、样式与组件配置保留在各 React 产品线，不能从 Vue 实时同步。
