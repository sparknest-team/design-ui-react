# React 三仓架构设计

三仓工程骨架已落地。设计依据是 Cedar Vue、Maple Vue 的 UI 构建配置和 lint 入口，以及 design-ui 的构建内核与 TS7 源码检查器。现有 React alpha 的文件布局、组件实现和构建脚本均可替换。

## 仓库和包

| 仓库 | 职责目录 | 所有权与依赖方向 |
| --- | --- | --- |
| design-ui-react | packages/ui-build、ui-doc-preview、ui-icons、theme-contract | 提供品牌无关的构建、文档预览、图标生成和主题契约工具。工具通过参数接收品牌配置，可独立安装、构建和测试。 |
| cedar-design-web-react | packages/cli、ui、shared、use | Cedar CLI 读取 UI 包内的 ui-build.config.mjs，调用 ui-build-react。桌面交互、样式、token、文档导航和示例由 Cedar 拥有。 |
| maple-design-mobile-react | packages/cli、ui、shared、use | Maple CLI 读取同一形状的产品配置，调用相同的 React 构建内核。移动端交互、安全区、手机预览和站点语言联动由 Maple 拥有。 |

目录使用职责名，公开包和私有包分别沿用所属 scope，包名以 -react 结尾。两端各自拥有 shared 纯函数和 use hooks。两端的 packages/icons 分别提供独立的 @cedar-design/icons-react 和 @maple-design/icons-react，图标目录按品牌消费。resolver、preset-unocss、preset-tailwindcss 在有实际消费者时按 Vue 对应目录建立，品牌图标、解析表和 preset 由产品仓库发布。Maple 专有的 playground、touch-emulator 等按移动端需求独立落地。

工具和产品只依赖 React 侧的包。组件运行时使用本品牌代码和 React peer，构建工具与文档预览只在开发或构建阶段使用。私有支持包随产物打包，公开依赖须可按发布版本安装。

## TS7 与 Oxlint

| 环节 | 设计入口 | 验收 |
| --- | --- | --- |
| 源码与公开类型 | 三仓采用同一 TS7 版本。产品将源码、测试与文档站的类型环境和发布声明配置分开。发布配置仅从公开源码生成声明。 | tsc 验证 TSX 和公开类型。消费项目从打包后的组件子路径导入类型，无需工作区别名或测试全局类型。 |
| 源码结构检查 | 使用 TS7 的 typescript/sync 和 typescript/ast 识别真实模块引用、类型导入和动态导入。图标生成器测试使用 TS7 校验生成的 TSX。 | 语法错误、跨框架引用及私有包泄漏使 CI 失败，注释与字符串示例可正常通过。 |
| 代码规则 | 每仓根目录提供 .oxlintrc.json 和只读 lint:check。启用 correctness、TypeScript、React 和 import 规则，Vitest 规则限定在对应测试。fix 使用独立命令。 | 根命令覆盖工具脚本、组件、测试及文档 TSX，排除生成产物。CI 使用 --max-warnings 0。产品可增加各自规则。 |

Vue 的 Cedar 在 UI 包配置 Oxlint，Maple 在仓库根配置。React 两个产品都选择根入口，以覆盖 CLI 和构建配置。Vue SFC 插件和 vue-tsc 的外部代码参数仅服务 Vue 文件，React 的类型链使用原生 TSX。

## 构建、文档与发布边界

产品配置声明品牌名、公开入口、组件样式、peer 和需打入产物的私有依赖。CLI 负责命令与配置加载。ui-build-react 负责模块构建、声明生成、Less 编译与失败退出。库构建可沿用 tsdown 的 TS7 声明生成器，站点由 Vite 构建。产品通过 package.json 的 exports 定义根入口、组件子路径和样式入口。

站点路由、品牌主题与语言状态留在产品。ui-doc-preview-react 负责呈现示例和复制源码。中英文 Markdown 各自引用可复制的完整 TSX，示例中的文案和 ARIA 名称使用当前语言。组件根据语义元素决定原生 ARIA 属性的归属。

## 重写顺序与完成条件

1. 先在 design-ui-react 建好 TS7、Oxlint、构建配置接口，用独立的小型 React 库验证 JS、声明与样式产出。
2. Cedar 和 Maple 分别建立薄 CLI 与产品配置，用一个最小公开入口打通两条构建链。产品 CI 各自运行 lint、类型检查、测试、库和文档构建，再从 tarball 在工作区外消费。
3. 以实际 tarball 验证公开导出、SSR 导入、组件按需样式和类型解析。两端都能独立通过后，再按新架构开始组件实现。

三仓已使用 TS7 原生语法树和 Oxlint。两个产品的 CLI 从 packages/ui/ui-build.config.mjs 加载配置，发布声明使用 packages/ui/tsconfig.release.json。design-ui-react 的 pnpm check 会编译独立示例库。两个产品的 pnpm quality 会在工作区外解包 UI，使用已安装的 React peers 做消费项目的类型检查和 Vite 构建。
