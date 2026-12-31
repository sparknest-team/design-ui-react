# Dialog 组件契约（React）

Cedar React 与 Maple React 的 `Dialog` 共享一致的受控/非受控状态、异步关闭守卫、实例句柄与命令式 API，并与 Vue 侧契约 1:1 对齐；仅组件前缀（`C` / `Mp`）、样式 Token 数值及桌面/移动交互细节允许按端侧区分。

## Props

- **状态与内容**：`open`、`defaultOpen`、`title`、`message`、`children`、`type`（`'info' | 'success' | 'warning' | 'error'`）。
- **布局**：`simple`、`width`、`top`、`titleAlign`、`messageAlign`、`alignCenter`、`fullscreen`、`draggable`、`flush`（常规模式下清零正文区内边距以承载通栏列表/Cell，保留标题与底部操作区内边距）。
- **按钮**：`footer`（`boolean | ReactNode | ((actions: { confirm, cancel, close }) => ReactNode)`）、`confirmButton`、`cancelButton`、`closable`、确认/取消按钮的 `Text`、`Loading`、`Disabled` 与 `Props`。
- **浮层**：`overlay`、`overlayClass`、`overlayStyle`、`overlayClosable`、`escToClose`、`lockScroll`、`popupContainer`（`false` 时禁用 Portal 原地挂载）、`zIndex`。
- **样式与守卫**：`dialogClass`、`dialogStyle`、`bodyClass`、`bodyStyle`、`hideTitle`、`unmountOnClose`、`overlayAnimationName`、`dialogAnimationName`、`beforeClose`。
- **无障碍**：`ariaLabel`、`closeButtonAriaLabel`。

`beforeClose` 是前置异步控制守卫 Prop（支持返回 `boolean | void | Promise<boolean | void>` 或兼容 `done` 回调），等待期间自动维护对应按钮加载防重与 `aria-busy`；返回 `false` 或 reject 时中止关闭且不触发事后关闭通知。

## 通知回调与实例方法

- **纯通知回调 Props**：`onOpenChange`、`onOpen`、`onOpened`、`onClose`、`onClosed`、`onConfirm`、`onCancel`、`onClickOverlay`、`onKeyEscape`。`DialogAction` 统一为 `'confirm' | 'cancel' | 'close'`。
- **Ref 实例方法（`DialogInstance`）**：暴露 `confirm(event?)`、`cancel(event?)`、`close()`。

## 命令式 API

统一提供 `Dialog.open`、`confirm`、`alert`、`info`、`success`、`warning`、`error`、`close`、`setDefaultOptions`、`resetDefaultOptions`。打开方法接受 `DialogConfig | string`，返回带 `{ close, update }` 控制句柄的 Promise。不提供直接调用 `Dialog(...)` 的非标准函数签名。

## 行为、无障碍与高度滚动

- 同时支持受控 `open`（`open !== undefined`）与非受控 `defaultOpen`。
- 管理打开时的初始焦点、Tab 焦点环循环、栈顶实例 `Escape` 响应以及关闭后的触发器焦点恢复。
- 普通与简洁模式默认最大高度 `90dvh`（回退 `90vh`），由 `--{c|mp}-dialog-max-height` Token 控制；标题与底部操作区固定不收缩，仅正文区在内容超长时滚动；`fullscreen` 模式下解除 `90dvh` 限制并使用 `100dvh`（回退 `100vh`）。
