# 事件与受控模型（React）

Cedar React 与 Maple React 遵循标准 React 受控/非受控状态模型，并在跨端业务语义、位置索引基准、异步拦截守卫和动态资源解析上与 Vue 侧 1:1 严格对齐：

## 1. 受控与非受控状态约定

- **主值模型（单一变更回调契约）**：统一使用 `value`（受控值）、`defaultValue`（非受控初始值）与**唯一变更回调 `onChange`**（值变更/确认通知；单颗 `Checkbox` 与单颗 `Radio` 因 `value` 表示选项标识值，其选中模型统一使用 `checked` / `defaultChecked` + `onChange`；严禁任何 React 组件公开 Props 暴露 `modelValue`）。**禁止同时暴露 `onValueChange` / `onModelValueChange` 与 `onChange` 双回调**；`onChange` 的第 1 个参数永远是新值 `nextValue: T`，原生事件或附加信息（如 `event`、`changedFile`、`previousIndex`、`dates`）一律置于第 2 个及后续参数，确保 `onChange={setValue}` 在全库任意组件直接可用。输入类组件（如 `Input`、`Search`）实时输入同步统一触发 `onChange`，回车/失焦提交确认统一触发 `onCommit` / `onSearch`。是否处于受控模式严格以 `value !== undefined`（或 `checked !== undefined`）判定，严禁使用 `Object.hasOwn(props, 'value')` 将透传的 `undefined` 锁死为受控，也严禁用 truthy 判定导致空字符串 `""`、`0` 或 `false` 退化为非受控；开发环境（`isDevelopment`）下传入受控值但未传 `onChange` 且非 `disabled` / `readOnly` / `readPretty` 时输出一次性 `console.warn` 提示。
- **`defaultValue` 生命周期**：仅在组件首次挂载时初始化内部非受控状态，不监听后续 `defaultValue` 引用变化、不在挂载初始化时触发 `onChange`、不反向修改父级传入对象；显式传入 `value` 时受控值始终优先。
- **具名独立状态（Vue 与 React 100% 同名）**：弹层、抽屉、动作菜单或内嵌预览面板的展开状态统一使用 `open` / `defaultOpen` / `onOpenChange`，不为凑成主值而强行改成 `value`。`Pagination` 的 `pageSize` / `defaultPageSize` / `onPageSizeChange`、选择器的 `inputValue` / `defaultInputValue` / `onInputValueChange`、日期面板视图 `pickerValue` / `defaultPickerValue` / `onPickerValueChange`、密码显隐 `visibility` / `onVisibilityChange` 等均保持各自单一 `on<Prop>Change` 受控通道（严禁并存 `on<Prop>Update`）；`FAB` 的 `visible` 控制整体显隐、`open` 控制动作菜单展开。
- **托管异步请求（`request` Promise + `AbortSignal` 契约）**：需要业务注入异步请求/上传传输执行器时统一命名为 `request`（不加 `custom` 前缀，不提供裸 XHR `action` / `headers` / `method` / `data` / `name` / `withCredentials` / `isSuccessResponse` 属性簇）；`Upload` 的 `request(file, { signal, onProgress })` 返回 `Promise`，内部自动绑定 `AbortController` 并在 resolve 时自动推进至 `success`（若返回对象带 `url` / `thumbnailUrl` 自动回填）、reject 时自动推进至 `error`；唤起文件选择器前的前置守卫统一为 `beforeChoose(event)`（不使用 `requestChoose`）。
- **数据标识与选项模型**：`Tree` / `TreeSelect` / `Select` / `Cascader` 业务数据节点统一使用 `value` / `label` / `children`；声明式子面板（如 `TabPane` / `CollapseItem`）使用必填且同组唯一的 `name` 作为业务标识，React `key` 仅用于虚拟 DOM 协调复用，不作为业务状态后备来源。`Switch` 的 `value` / `defaultValue` 支持自定义选中/未选中实际选项值，不退化为仅限布尔的 `defaultChecked`。

## 2. 位置索引与页码基准规范（0-based `index` 原则）

- **唯一例外**：仅 `Pagination` 的页码（`current` / `defaultCurrent` / `page=1`，直接对应后端分页参数）从 **`1`** 开始。
- **全库其余所有基于位置/顺序的组件**（包括 `ImagePreviewGroup`、`Carousel`、`Steps`、`TabBar`、`Upload`、`List`、`Table`、`VerificationCode`、`Slider` 等）：受控值（`value`）、默认值（`defaultValue: 0`）、`ref` 实例方法（如 `to(index)` / `open(index)`）、回调参数与自定义渲染参数**一律从 `0` 开始，且参数名统一命名为 `index`（及 `previousIndex`）**；界面上向人类展示的 `1 / N` 页码或步骤圆圈数字 `1, 2, 3` 仅在组件渲染层内部做 `index + 1`。

## 3. 异步动作拦截与通知事件分离规范（`before*` 守卫 + 纯通知 `on*`）

凡涉及「内置默认 UI 动作（关闭、切换、删除、确认、预览、下载等）+ 可能需要异步校验/自定义接管 + 需要事后埋点监听」的场景，**严禁将异步拦截与事后通知混入同一个 `onXxx` 回调**（避免业务为了埋点监听误覆盖默认行为，或仅靠同步 `event.preventDefault()` 无法等待 `await` 异步请求与自动按钮防重）：

- **前置异步守卫（Props）**：统一命名为 `beforeXxx`（如 `beforeClose`、`beforeChange`、`beforeRemove`、`beforePreview`、`beforeDownload`，**不使用 `onBeforeXxx`**），支持返回 `boolean | void | Promise<boolean | void>`：
  - 业务显式传入的 `loading` 与守卫执行期间的内部 `pending` 是两个独立状态源，视觉反馈取逻辑或（OR）；`Promise` 等待期间组件自动维护触发按钮防重锁 / `disabled` / `aria-busy`；
  - 返回 `false` 或 Promise reject 表示否决或已由业务自定义接管，组件立即恢复等待态、终止内置默认动作，且**不触发**事后完成通知回调（防止埋点误报）；返回 `true` 或 `undefined` 则继续完成内置默认动作；
  - 组件重置、卸载或失活后的过期异步结果必须自动作废，不得写回或错误清除新一轮等待状态。
- **事后纯通知回调（Callback Props）**：统一命名为 `onXxx`（如 `onClose`、`onChange`、`onRemove`、`onPreview`、`onDownload`、`onClick`），**不读取回调函数返回值、不根据 async 返回值隐式推导按钮 loading**（`Button` / `SplitButton` 的等待态由显式 `loading` 控制），专供业务状态同步与无损埋点。
- **并发与竞态细节**：`Upload` 的 `beforeAdd` / `beforeRead` / `beforeUpload` / `beforeRemove` / `beforePreview` 按文件汇总并发等待，不串行阻塞不同文件；`Tabs` / `TabBar` 的 `beforeChange` 保持不同目标的最后请求优先、同一目标不重复提交；`SwipeCell` 关闭守卫异常通过 `onGuardError` 通知并安全恢复。

## 4. 带有效期动态资源地址解析规范（`resolveUrl` 纯地址解析属性）

涉及图片、头像、音视频或附件链接（`Image`、`ImagePreview` / `ImagePreviewGroup`、`Upload`、`Avatar`）支持私有对象存储（OSS / S3 / MinIO 临时签名 URL）时：

- **保持原始数据字段纯净**：`src`、`imageUrl` 与表单数据项 `UploadFileItem.url` / `thumbnailUrl` 永远保持纯字符串（`string | undefined`），严禁要求业务在受控表单 JSON 状态里塞入函数。
- **统一通过 `resolveUrl` Prop 按需解析/刷新**：`resolveUrl` 返回 `string | undefined | Promise<string | undefined>`（多动作组件在上下文传入 `{ action: 'thumbnail' | 'preview' | 'download' }`）：
  - 有初始短期 URL 时首屏直出（零额外请求），组件存活及预览弹窗反复开关期间自动复用已解析地址（命中浏览器缓存），仅在 `<img>` 加载失败（如 403 签名过期）时自动单次重调 `resolveUrl` 刷新，并在点击下载时实时调用 `resolveUrl` 获取最新下载地址；
  - 无初始 URL（仅存业务 `fileKey` / `id`）时，媒体展示项在挂载（或 `lazy` 进入视口）时按需解析，普通文件列表项平时不发请求、仅在点击预览/下载时按需解析（`Upload` 按 `file.isImage` > 组件 `isImage` > MIME/后缀推断识别图片，`picture` / `picture-card` 模式下无后缀纯 ID 默认按图片试探加载，失败退回文件占位），并将解析出的真实 `{ url }` 传递给下游 `beforePreview` / `beforeDownload` 与 `onPreview` / `onDownload` 形成完整闭环。
