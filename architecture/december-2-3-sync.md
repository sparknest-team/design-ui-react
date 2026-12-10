# 2026 年 12 月 2–3 日 React 同步记录

以北京时间和三个源仓库的本地提交为准。下表记录两天前最后一个主线提交与本次核对到的提交。文件数取两点之间的净变化，包含文档、脚本、样式、发行记录和生成文件。

| 来源 | 起点 | 已盘点至 | 净变更文件 |
| --- | --- | --- | ---: |
| design-ui | `4db5201490` | `b6152c9923` | 27 |
| cedar-design-web | `4d79682dff` | `9e27cde9c4` | 426 |
| maple-design-mobile | `0db678e899` | `dcae43698d` | 604 |

## 12 月 3 日远端主线复核

12 月 4 日重新获取三个仓库的 GitHub 分支，对照上表盘点至的提交与北京时间 12 月 3 日最后的 `origin/main`。

| 仓库 | 主线提交 | 相对上次盘点的实际文件差异 |
| --- | --- | --- |
| design-ui | `e444c42d82` | 两棵 Git 文件树完全一致。 |
| Cedar Vue | `b6ef99d556` | Alert 文档修正已包含在先前盘点中。主线随后发布 UI 1.7.0，剩余差异为 changeset 清理、包版本与 CHANGELOG。 |
| Maple Vue | `0c21b43d5d` | 反馈组件、测试与示例下载已包含在先前盘点中。主线随后发布 UI 1.8.0，剩余差异为 changeset 清理、包版本与 CHANGELOG。 |

这次对比确认了晚间合并和发版的范围。React 组件的行为、示例和独立发版验证进度见下文；两套 React 包沿用自身版本。

## design-ui

| 提交 | 来源变更 |
| --- | --- |
| `86c00ee` | fix(docs): verify rendered themes and exact demo source (#63) |
| `d9c1589` | chore(release): version packages and update changelogs (#64) |
| `0a0f265` | fix(tooling): align documentation checks and build workers (#65) |
| `72b2dc0` | chore(release): version packages and update changelogs (#66) |
| `d4b9b00` | docs: 对齐表单属性规范和日期面板说明 (#67) |
| `b6152c9` | docs: align feedback appearance and loading guidance |

## cedar-design-web

| 提交 | 来源变更 |
| --- | --- |
| `e9f9578f` | feat(ui): update temporal range editing and documentation tooling (#66) |
| `9d2c134e` | chore(release): version packages and update changelogs (#67) |
| `72703ef3` | ci: publish npm packages when the version PR merges (#68) |
| `8ee251f5` | docs: use the English date range picker example (#69) |
| `152e6cc2` | fix(ui): 简化原生属性与触发锚点 API，兼容 Webpack 4 (#70) |
| `ef57476a` | chore(release): version packages and update changelogs (#71) |
| `42b5e72a` | feat(ui): align feedback variants and add message overlays |
| `c7a843f9` | docs: refresh downloads from formatted examples |
| `95921d03` | test(ui): verify feedback demo interactions and release contracts |
| `6bd0b8ed` | 合并反馈组件外观与消息遮罩；相对上次盘点无新增运行时差异。 |
| `9e27cde9` | 清理 Alert 中文文档空标题「视觉变体」。React Alert 文档无此空标题。 |

UI 源码涉及 `_components`、`_utils`、`alert`、`auto-complete`、`button`、`cascader`、`checkbox`、`color-picker`、`config-provider`、`date`、`date-range`、`filter-form`、`form`、`index.html`、`input`、`input-number`、`locale`、`mention`、`menu`、`message`、`notification`、`pagination`、`popconfirm`、`popover`、`radio`、`rate`、`scheduler`、`search`、`select`、`slider`、`style`、`table-column-manager`、`tabs`、`textarea`、`time`、`time-range`、`tooltip`、`transfer`、`tree`、`trigger`、`typography`、`verification-code`。

## maple-design-mobile

| 提交 | 来源变更 |
| --- | --- |
| `00915e77` | feat(ui): update temporal range editing and documentation tooling (#81) |
| `a88241ab` | chore(release): version packages and update changelogs (#82) |
| `89cdd654` | ci: publish npm packages when the version PR merges (#83) |
| `1ef2b06a` | test: select endpoint grouping in range editor fixtures (#84) |
| `37709509` | fix(ui): 简化原生属性与触发锚点 API，兼容 Webpack 4 (#85) |
| `ebba0a67` | chore(release): version packages and update changelogs (#86) |
| `db92c2df` | feat(ui): align feedback variants and add message overlays |
| `5fc74812` | docs: refresh downloads from formatted examples |
| `dcae4369` | test(ui): verify feedback demo interactions and release contracts |

UI 源码涉及 `_components`、`_utils`、`action-sheet`、`alert`、`atomic-css`、`atomic-usage`、`auto-complete`、`breadcrumb`、`button`、`carousel`、`cascader`、`cell`、`checkbox`、`code`、`color`、`count-to`、`countdown`、`date`、`date-range`、`fab`、`field-decorator`、`floating-panel`、`form`、`icon`、`image`、`index-bar`、`index.ts`、`input`、`input-number`、`link`、`loading`、`locale`、`maple-vue.ts`、`mention`、`menu`、`message`、`pagination`、`palette`、`people-select`、`picker`、`popover`、`popup`、`radio`、`rate`、`ripple`、`search`、`select`、`signature`、`skeleton`、`slider`、`statistic`、`style`、`switch`、`tab-bar`、`tag`、`textarea`、`theme-provider`、`themes`、`time`、`time-range`、`tooltip`、`trigger`、`typography`、`upload`、`utilities`、`utils`、`verification-code`。

## React 验收进度

- 两库 Button、Alert 的新变体已接入 React 参数、样式和双语示例。独立安装包消费检查包含五个变体及 Button.Group 继承。
- Cedar Notification 已同步中性状态、五种变体和同 ID 外观更新。中英文页面已验证描边切换到浅底细边、关闭和完整源码，独立消费已验证五种变体的 ESM/CJS 渲染。
- 两库 Message 已同步六种状态、五种外观、独立加载和遮罩、primary 快捷方法及 loading 快捷方法的常驻默认值。中英文页面已实测遮罩阻挡背景点击、消息关闭后成功保存，完整源码与消费示例一致。
- Maple 时间范围分组已验证两种模式、直接字段和弹窗、中英文确认及独立打包。
- Cedar 时间范围已同步端点分组，独立面板和直接字段均有回归。两种语言下从结束输入框打开，键盘选分钟后确认，焦点回到结束输入框。
- Maple Date 和 DateRange 已对齐 emptyValue 工厂、数组复制、清空草稿及受控打开被拒绝后的处理。390px 中英文预约日期示例已验证取消保留原值、确认清空和源码复制。独立日期面板的属性声明及安装包消费已核对。
- 日期范围分组两库已有源码和部分测试，仍需对照这两天的新增行为复核。
- 原生字段属性、触发锚点、旧打包器消费、中英文示例下载、主题检查、文档工具和发布工作流，均保留在本次核对范围。组件入口及旧测试通过不能代替新增契约验证。
- 来源版本与发布记录用于追溯，各 React 包继续使用自己的包名、版本和依赖。

- Maple DateRange、DateRangePicker 默认取 part，端点编辑显式取 endpoint。已验证直接字段、弹层、年月端点视口、独立包默认值及中英文页面反向选日的确认结果。

- Cedar DateRangePicker 端点快捷时间已补齐隐藏禁用项、按秒匹配选中态、定位最近的后续半小时时刻；中英文示例已实测点击、确认及源码。

- Cedar React 的 Trigger 已迁移显式原生锚点契约，完成嵌套按钮的交互、类型、SSR、双语页面和安装包验证。Maple React 同样已迁移并保留上游独有的 TriggerReferenceAttrs 类型导出。已验证在外部锚点与嵌套按钮之间切换、动态弹层角色及 390px 中英文示例。

- 两个 React 仓库的 Form.Item 均已迁移到顶层 htmlFor。两库四份中英文示例实测标签点击聚焦，滑块延迟聚焦、取消和独立包标签渲染均通过。

- 两库 Form.Item 的原生子控件已覆盖动态分组与标签 ID 清理，InputTag 作为单个编辑器参与关联。四份中英文「配送联系方式」示例已实测。

- React 构建工具现将 ESM 和 CommonJS 产物编译为 ES2019；已用 Webpack 4.46.0 和 React 19.2.0 从两库独立安装包构建生产页面，验证根入口、Button/Input 子路径、三种样式、真实浏览器渲染及点击。消费配置见两个 React 仓库的 docs/VALIDATION.md。

- Cedar 与 Maple 的 React DateRange、TimeRange 已移除按端点传入的 inputAttrs 类型和属性定义。四个字段验证了动态占位文案、缺项、空字符串和共享 aria-describedby。相关交互测试 Cedar 161 项、Maple 165 项通过。两库均通过类型检查、Oxlint、构建和独立消费校验，安装包类型拒绝旧配置。八份中英文网页示例源码逐份匹配对应 TSX。其余顶层原生字段属性仍须按组件核对。

- 两库 DateRange、TimeRange 的直接编辑模式已核对原生表单归属及字段约束。独立安装包编译了 name、form、required、list、pattern、minLength、maxLength。四个字段实测按起止顺序提交同名值，动态更新表单和字段名后仅新表单收到值，禁用后排除。两库的中英文 TimeRange 构建页面均实测提交，四份页面源码与公开 TSX 一致。相关回归 Cedar 163 项、Maple 167 项通过。

- Cedar、Maple 的 Input、Textarea 及其 Search、AutoComplete 包装入口已同步顶层原生属性契约。分页、验证码、Select 及 Cedar 颜色输入的相关调用已迁移。验证了原生事件、表单字段、受控格式化和 aria-invalid 随组件错误恢复。两库各四份中英文页面示例实测包裹编号过滤、配送备注提交及完整源码。全库测试 Cedar 1348 项、Maple 1119 项通过，两库类型、Oxlint、样式基线、包边界、构建和独立消费通过。InputNumber、Radio 等独立字段仍须按各自公开契约核对。

- 两库 InputNumber 和 Radio 已使用顶层原生属性，独立安装包类型拒绝旧 inputAttrs。Cedar 颜色面板各通道的数字字段已迁移。数字字段在直接和弹层模式下均验证了外部表单归属、必填、十进制键盘提示覆盖和关闭自动填充；Radio 验证了原生必选组和仅提交选中值。两库中英文页面共八份源码核对一致，实测提交加急配送和通过公开实例选中弹层数字。相关回归 Cedar 72 项、Maple 70 项通过，类型、Oxlint、构建与独立消费通过。

- 两库单值 Date、Time 已同步顶层原生字段属性，独立消费类型拒绝旧 inputAttrs。直接编辑模式下验证外部表单提交、字段动态改名、必填、输入法事件、焦点回调次数及原生键盘事件取消。Cedar 166 项、Maple 170 项日期与时间相关测试通过；类型、Oxlint、构建和安装包消费通过。八份中英文示例已核对源码与原生字段属性，时间框实测方向键打开、Escape 关闭。

- 两库 Slider 的 showInput 数字字段已同步表单错误外观与原生校验状态；范围容器显式指定角色时按 Vue 契约处理继承标签。两库各两份价格范围示例实测直接输入、两端错误样式与修正后恢复，网页源码均与 TSX 对应。Slider、InputNumber、Form 相关测试 Cedar 62 项、Maple 73 项通过，类型、Oxlint、构建与安装包消费通过。

- Cedar Popconfirm 的中英文示例已采用 renderReference，在同一工具栏中仅绑定归档按钮。两种语言的网页源码均与对应 TSX 一致；实测预览只更新状态、归档打开对话框、Escape 关闭后焦点回到归档按钮。Popconfirm 和 Trigger 的 24 项测试通过，覆盖受控关闭请求被拒绝和接受后的焦点。独立消费验证还在 ESM、CommonJS 两种入口检查了绑定按钮的 aria-controls 指向弹层以及同级按钮的原生标记。

- Cedar Menu 的公开 MenuSlots 类型已包含 renderReference；中英文页面与 Markdown 均使用嵌套按钮示例。菜单 8 项测试通过，其中覆盖同级按钮隔离、方向键进入子菜单以及选中后焦点返回绑定按钮。双语页面实测 ArrowUp 定位 PDF、Enter 选中并返回、同级操作重置为 CSV，展示源码与对应 TSX 一致。类型、Oxlint、构建与独立包消费通过。

- Cedar、Maple 的 Rate 已按 Vue 行为使用显式匹配的表单标签；同一 FormItem 中的其他评分控件不会误用该标签，切换目标及显式指定空名称均有回归测试。两库中英文页面共四份源码与 TSX 一致，实测点击标签聚焦对应评分、按 ↑ 从 2.5 调至 3。Rate、Form 相关测试 Cedar 39 项、Maple 50 项通过，两库类型、Oxlint、构建及含双评分标签检查的独立安装包消费通过。

- Cedar、Maple Slider 的表单标签按 htmlFor 与滑块 id 显式关联。单值模式仅手柄及数字输入框继承该名称，范围模式的分组继承表单标签且两端保留各自的名称。回归覆盖显式空标签、切换表单目标、错误状态和帮助文案。两库四份双语示例源码核对一致；网页实测命名分组、两个独立端点名称及用方向键把最低价格从 20 调到 25。Slider、Form、InputNumber 相关测试 Cedar 63 项、Maple 74 项通过，类型、Oxlint、构建与安装包消费通过。

- 两库 VerificationCode 已核对各输入格的 inputMode、autocomplete、aria-invalid；Cedar 仅首格使用 one-time-code，Maple 全部使用 off。无剪贴板数据的粘贴事件按空文本处理，默认情况下保留已有验证码。双语四份网页示例均验证整码输入、按位显示、完成提示和完整源码。VerificationCode、Input 相关测试 Cedar 48 项、Maple 53 项通过，两库类型、Oxlint、构建、安装包服务端原生属性检查与独立消费通过。

- 两个 React 产品仓库新增 Publish 工作流，对应 Vue 12 月的版本 PR 合并触发条件。仅处理 main 上本仓 changeset-release/main 的已合并 PR，另支持手动与 design-system-release 调度。复用质量检查，按各自 UI 包名校验 tarball 并按版本标签发布；各仓私有工具不会进入 npm 发布列表。跨仓工具 checkout 已改用现有 sparknest-team/design-ui-react。两库均用实际打包文件和模拟注册表响应在本地验证了新版本 npm publish --dry-run、已发布版本跳过及查询失败停止；线上 GitHub Actions 和 npm 可信发布配置尚未实测。本次未创建版本 PR，也未发布。

- 两库 Message 已验证加载遮罩在默认 body 尚不可用时的调用，显式 iframe 容器仍可显示消息。先在离线容器显示加载消息、再将容器接入页面并按同一 ID 更新为成功状态，会保留原有 alert 节点。

- 日期范围专项复核已验证 Cedar 同日反序时间的错误、半小时修正、确认以及直接字段和独立面板的分组切换。Maple 弹窗空范围提示与实例焦点已修正，双语构建页已验证；弹窗中两个端点各自可打开编辑器，面板初次选中开始日期，Escape 返回实际打开弹窗的端点。已在 390px 中英文页面实测只读端点可用 Tab 聚焦、Enter 保持关闭，网页复制的完整 TSX 与对应语言文件一致。

## 12 月 4 日工作区增量

本次同时读取已有提交、相对 HEAD 的修改及未跟踪文件。18:36 复核时，Cedar Vue 基线为 `9e27cde9`，39 个变动文件；Maple Vue 为 `dcae4369`，29 个变动文件；design-ui 为 `b6152c9`，4 个变动文件。Maple 验收期间新增的 mobile-summary-family 回归也已纳入。

| 来源 | React 对应实现与验证 |
| --- | --- |
| Cedar 日期、时间范围面板和样式 | 默认双日历与双时间列共用底部切换。标题显示格式化时间，可用标题或时间选项激活端点。时间列使用覆盖式滚动条。两日历模式的「此刻」按 exchangeTime 处理反序草稿。日期时间相关回归 223 项通过。 |
| Maple 日期、周期和时间范围面板 | 按端点编辑显示两行起止按钮。并排滚轮显示两端草稿，标题只读，操作滚轮切换活动端。「此刻」修改活动端，确认后提交。日期时间相关回归 283 项通过。实际页面验证点击静态标题保持活动端、聚焦结束滚轮切换活动端，以及「开始时间」「结束时间」的可见性。 |
| Cedar 菜单、两库双语 Markdown 和 Maple 手机示例编排 | 两站的导航均有 Date、DateRange、Time、TimeRange 四个字段入口，独立面板在字段页的 Picker 章节。页内目录可直达面板。八个直达链接已用构建页面逐个打开。更换语言后，当前语言的完整字段、面板与配置示例均可复制。Maple 精确到秒的示例使用 TimeRangePicker。Cedar 日期范围字段和独立面板分别保留纯日期和日期时间值，并用品牌 Checkbox 切换。 |
| design-ui 示例组织规则与两条 changeset | 两个独立 React 文档站显式绑定字段和面板的示例与源码，分别维护 Markdown 和 TSX。面板有独立章节，同名基础案例不会覆盖字段示例。两库各有对应 React UI 包的变更说明。 |

Cedar 四个面板页共 42 个可切换配置，Maple 共 47 个。选项按 React API 表达。两库中英文共 48 个复制按钮的内容逐字匹配独立 TSX。两库类型检查、Oxlint、样式基线、文档构建及安装包消费通过。独立消费编译包含 Cedar 330 份和 Maple 308 份全站示例。以上验证覆盖本次日期增量；其余公开组件仍按各库的逐项记录验收。
