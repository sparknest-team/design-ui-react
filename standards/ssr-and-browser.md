# SSR 与浏览器兼容性（React）

- 模块顶层、组件函数体（render 阶段）和 `useMemo` / `useState` 初始化逻辑中，**严禁无保护访问 `window`、`document`、`navigator`、`HTMLElement`、`ResizeObserver` 等浏览器全局对象**。
- 真实 DOM 读写、尺寸测量与全局事件订阅统一放在 `useEffect` / `useLayoutEffect`（配合 SSR 安全同构 Hook）或 `typeof window !== 'undefined'` 保护分支内。
- 定时器、`MutationObserver` / `ResizeObserver` / `IntersectionObserver`、全局事件监听必须在 `useEffect` 清理函数中完整销毁，且能够通过 React `<StrictMode>` 双次挂载/卸载检验。
- 组件内部生成的无障碍关联 ID（如 `aria-controls`、`aria-labelledby`、`aria-describedby`）统一基于 React `useId()` 派生，杜绝服务端 `renderToString` 与客户端 `hydrateRoot` 出现 ID 不匹配（hydration mismatch）。
- Portal 浮层在 SSR 首屏无 `document.body` 时必须安全降级且支持水合后平滑接管；局部语言与阅读方向在 SSR 请求中一律通过根节点 `<ConfigProvider>` / `<LocaleProvider>` 隔离，禁止修改模块级全局语言单例。

支持基线：现代 evergreen 浏览器（Chrome、Edge、Firefox、Safari）最近两个稳定版本；移动端 iOS Safari 最近两个稳定版本、Android Chrome 最近两个稳定版本（编译语法下界与 Vue 侧一致：Chrome/Edge 111、Firefox 121、Safari 16.4）。

CI 门禁（`pnpm package:check`）强制验证：Node ESM/CJS 产物直接导入、SSR `renderToString` 渲染无报错、外部消费者 `tsc` 类型检查与 Vite 生产打包。
