# AGENT Instructions — 森知平台前端（frontend）

本仓库为北京林业大学《Java Web 技术》课程设计——**森知野生动植物识别与知识服务平台** 前端仓库，统一承载**桌面端 Web** 与**移动端 H5（供 Android `WebView` 容器加载）**。

## 1. 核心技术栈与工程规范

- **基础框架**：React + TypeScript + Vite（严格遵守 TypeScript 类型约束，避免滥用 `any`）。
- **UI 组件与样式**：Tailwind CSS + **`shadcn/ui`**（https://github.com/shadcn-ui/ui）；优先复用 `src/components/ui/` 下的基础组件与项目公共业务组件。
- **推荐配套库**：`react-router-dom`（Hash 路由）、`axios`、`@tanstack/react-table`、`react-hook-form` + `zod`、ECharts / Recharts、Leaflet（WGS84 地图）。
- **双端同仓路由**：
  - 使用 **`HashRouter`**，确保打包合入后端 Tomcat 静态资源后刷新不出现 404。
  - 桌面端与移动端 H5 通过路由前缀区分（如桌面端 `/...`，移动端 `/m/...`），共用 `src/api/` 与 `src/types/`，严禁复制两套接口逻辑。

## 2. 目录结构、模块分工与隔离规范

修改任意目录或业务模块前，请先阅读仓库总览 [README.md](README.md) 及对应子目录的 `README.md`，确认路由前缀、组件复用与职责边界。

### 公共与基座目录索引

- 仓库总览：[README.md](README.md)
- 契约与验收清单：[docs/README.md](docs/README.md)
- 接口与类型（M1 基座 + 分模块）：[src/api/README.md](src/api/README.md) | [src/types/README.md](src/types/README.md)
- 状态、钩子与工具：[src/stores/README.md](src/stores/README.md) | [src/hooks/README.md](src/hooks/README.md) | [src/utils/README.md](src/utils/README.md)
- 布局与路由（M1 基座 + 分模块）：[src/layouts/README.md](src/layouts/README.md) | [src/routes/README.md](src/routes/README.md) | [src/routes/modules/README.md](src/routes/modules/README.md)
- 组件目录：[src/components/README.md](src/components/README.md)（[ui](src/components/ui/README.md) · [common](src/components/common/README.md) · [map](src/components/map/README.md) · [species](src/components/species/README.md)）
- 业务页面总规范：[src/pages/README.md](src/pages/README.md)

### 9 人业务模块索引（与 `backend` M1–M9 严格对齐）

| 模块 | 双仓统一分支 | 业务页面目录（`src/pages/*` README） | 对应后端包 | 必查统一列表（复选/批删/分页） |
| :--- | :--- | :--- | :--- | :--- |
| **M1** | `feature-auth-core` | [auth](src/pages/auth/README.md)、[home](src/pages/home/README.md) | `auth`、`file` | 账号列表 |
| **M2**（胡洪瑞） | `feature-species` | [species](src/pages/species/README.md) | `species` | 分类列表、物种列表、我的收藏 |
| **M3** | `feature-kg-qa` | [knowledge](src/pages/knowledge/README.md)、[qa](src/pages/qa/README.md) | `knowledge`、`qa` | 知识关系列表、问答会话列表 |
| **M4** | `feature-identify-sample` | [identify](src/pages/identify/README.md)、[sample](src/pages/sample/README.md) | `identify`、`sample` | 识别历史、图像/音频样本列表 |
| **M5** | `feature-community-notify` | [community](src/pages/community/README.md)、[notification](src/pages/notification/README.md) | `community`、`notification` | 社区帖子、审核/举报、站内通知 |
| **M6** | `feature-expert` | [expert](src/pages/expert/README.md) | `expert` | 专家申请、专家问题、复核记录 |
| **M7** | `feature-org-area-plan` | [org](src/pages/org/README.md)、[workarea](src/pages/workarea/README.md)、[taskplan](src/pages/taskplan/README.md) | `org`、`workarea`、`taskplan` | 单位、项目、作业区/分区、任务 |
| **M8** | dqadsg（丁淇安，GPS 核验与现场采集） / Kaka0124（李海波，验收业务与统计导出）<br>`feature-field-exec-dingqian` / `feature-field-exec-lihaibo` | [fieldexec](src/pages/fieldexec/README.md)、[export](src/pages/export/README.md) | `fieldexec`、`export` | 观察记录、架次/验收列表 |
| **M9** | `feature-overview-classic` | [overview](src/pages/overview/README.md)、[audit](src/pages/audit/README.md) | `overview`、`audit` | 概览明细表、业务操作日志 |

### 前端模块隔离红线

- 日常开发仅修改本模块 `src/pages/<模块>/`、`src/routes/modules/`、`src/api/` 与 `src/types/` 下对应文件。
- **禁止跨模块直接引用其他 `src/pages/<其他模块>/` 内部私有组件**；跨模块页面流转一律通过 `HashRouter` 路由与查询参数完成。
- 改动 `package.json`、`vite.config.ts`、`src/api/request.ts`、`src/layouts/`、`src/routes/index.tsx`、`src/components/common/` 等公共基座前须先与 M1（组长）对齐。
- 桌面端与移动端严禁复制两套接口调用逻辑。

## 3. 前后端分离与 Apifox 接口契约

- 本仓库独立于后端仓库开发，**所有接口路径、请求参数、返回字段与状态枚举严格以团队 Apifox 文档（或导出的 OpenAPI 契约）为准**，禁止自行臆造未约定字段。
- 所有请求通过统一封装的 HTTP 客户端（如 `src/api/request.ts`）发出：
  - 默认携带凭证（`withCredentials: true`），配合后端 `HttpSession` 登录态；
  - 开发期通过 `vite.config.ts` 代理在 **Apifox Mock** 与 **本地 Tomcat（`8080`）** 之间切换；
  - 统一响应拦截：遇到 `401` 清理登录状态并跳转登录页；遇到 `403` 给出明确权限提示。
- **安全红线**：严禁在前端代码或环境变量中硬编码大模型 API Key、数据库口令等敏感信息。

## 4. 课设必查 UI 与交互规范

- **全系统统一表格与批量删除**：
  - 所有业务列表页须复用统一表格组件，满足：最左列复选框、全选本页/取消全选、已选计数、单删与批量删除按钮（未勾选或无权操作时禁用并说明原因）、服务端分页；
  - 翻页或变更筛选条件时自动清空已选状态；删除末页最后一条数据后自动回退至上一有效页；
  - 批量删除确认弹窗与结果反馈必须明确展示成功数、失败数及失败原因。
- **移动端适配（严禁直接压缩桌面宽表）**：
  - 所有核心功能（含管理员与超管数据概览）均须在移动端视图覆盖，使用底部导航 + 卡片列表（同样保留复选框、全选、批量删除与分页）+ 抽屉式分类树/触屏表单；
  - 所有移动页面须在 **`360px` 与 `390px`** 视口宽度下验证无横向溢出与错位。
- **Android 容器桥接降级**：
  - 调用 GPS 定位与文件/相机上传时，优先检测 `window.AndroidBridge`（存在则走原生桥接）；在普通浏览器预览时提供清晰提示及手工输入/地图选点降级能力。
- **智能能力边界展示**：若后端返回“模拟模式 / 模拟结果”标识，界面必须显著标注，不得误导为真实模型推理。

## 5. Git 分支与协作规范

- **禁止在 `main` 分支直接修改开发**（仅仓库初始化由维护者提交基座）。
- 开发新功能前先同步最新 `main`，切出个人/模块分支：`feature-{个人或模块标识}`（须与 `backend` 同模块分支名 M1–M9 保持一致）。
- 提交 PR 前必须在本地执行 `npm run lint` 和 `npm run build` 确保无报错与类型错误。
- 若 PR 出现分支冲突，请与对应冲突代码修改人协商解决，禁止直接覆盖他人改动。
- 严禁提交 `node_modules/`、`dist/`、`.env.local`、`.idea/`、`*.iml` 等本地文件。
