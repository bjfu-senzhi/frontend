# 森知野生动植物识别与知识服务平台 — 前端仓库（`frontend`）

北京林业大学《Java Web 技术》课程设计前端工程，统一承载**桌面端 Web** 与**移动端 H5（供 Android `WebView` 容器加载）**。

## 1. 技术栈与架构概览

- **基础框架**：React + TypeScript + Vite + Tailwind CSS + **`shadcn/ui`**（严格遵守 TypeScript 类型约束，避免滥用 `any`）。
- **双端同仓路由**：使用 **`HashRouter`**（确保打包合入 Tomcat 静态资源后刷新不 404），桌面端 `/` 与移动端 `/m/` 共用 `src/api/` 与 `src/types/`。
- **前后端分离与 Apifox 契约**：统一通过 `src/api/request.ts`（`axios` + `withCredentials: true`）发请求，开发期通过 `vite.config.ts` 代理在 **Apifox Mock** 与 **本地 Tomcat（`8080`）** 之间切换；严禁在前端代码中硬编码模型 API Key 或数据库口令。
- **Android 桥接与降级**：优先检测 `window.AndroidBridge` 调用原生 WGS84 GPS 与文件/相机选择；普通浏览器预览时提供手工输入与地图选点降级。

## 2. 目录结构说明

| 目录 | 用途 | 维护责任 |
| :--- | :--- | :--- |
| `docs/` | Apifox 导出契约、15 类必查列表验收清单、双端路由与状态枚举说明 | M1 牵头，全员共同维护 |
| `src/api/` | 统一 HTTP 客户端（`request.ts`）与 9 人分模块接口封装 | M1 维护 `request.ts`，M1–M9 分模块维护 |
| `src/types/` | 公共响应/分页/批删类型与各业务模块 TypeScript 接口定义 | M1 维护 `common.ts`，M1–M9 分模块维护 |
| `src/stores/` | 登录态与权限、分类树展开态、超管概览筛选条件、未读通知角标状态 | M1、M2、M5、M9 按需维护 |
| `src/hooks/` | 全局复用 Hooks（权限判断、视口断点、`AndroidBridge` 定位上传、列表分页） | M1 牵头维护 |
| `src/utils/` | 原生桥接封装、WGS84 坐标（6 位小数）校验与格式化、文件校验与脱敏 | M1 维护 |
| `src/layouts/` | `DesktopLayout`（左侧功能树+右上用户栏）与 `MobileLayout`（底部导航+顶栏） | M1 维护 |
| `src/routes/` | `HashRouter` 总入口、`Guard.tsx` 权限守卫与 `modules/` 9 人分模块路由 | M1 维护基座，M1–M9 各自维护子路由 |
| `src/components/` | `ui/`（`shadcn/ui`）、`common/` 公共业务组件、`map/` 地图组件、`species/` 分类树 | M1 维护 `ui`/`common`，M2 维护 `species`，M7/M8/M9 协同 `map` |
| `src/pages/` | 17 个垂直业务页面目录（均含桌面端 `/` 与移动端 `/m/` 视图，当前暂未生成代码） | M1–M9 按模块隔离维护 |

## 3. 9 人垂直模块分工映射表（与 `backend` M1–M9 100% 对齐）

| 编号 | 双仓统一分支名 | 负责模块 | 前端页面目录 (`src/pages/*`) | 对应后端模块包 (`backend/module/*`) | 必查统一列表（复选/批删/分页） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M1** | `feature-auth-core` | 前端基座、双端布局与首页、登录认证、账号角色、公共上传 | `auth`、`home`（及 `api`、`layouts`、`routes`、`components/common`、`components/ui`、`utils`） | `auth`、`file`（及 `common`、`config`） | 账号列表 |
| **M2** | `feature-species` | 7 级生物分类树（三栏/移动抽屉）、物种图鉴、收藏与资料修订 | `species`（及 `components/species`） | `species` | 分类列表、物种列表、我的收藏 |
| **M3** | `feature-kg-qa` | 知识关系图谱、“知道”智能问答（溯源与转专家） | `knowledge`、`qa` | `knowledge`、`qa` | 知识关系列表、问答会话列表 |
| **M4** | `feature-identify-sample` | “识图”（4 类）、“知音”声音辨识、全平台物种样本中心 | `identify`、`sample` | `identify`、`sample` | 识别历史列表、图像/音频样本列表 |
| **M5** | `feature-community-notify` | 社区交流分享、内容审核与举报、全站站内通知中心 | `community`、`notification` | `community`、`notification` | 社区帖子列表、审核/举报列表、站内通知 |
| **M6** | `feature-expert` | 专家认证管理、专家问答工作台、识别/观察专业复核 | `expert` | `expert` | 专家申请列表、专家问题列表、复核记录 |
| **M7** | `feature-org-area-plan` | 多单位与成员隔离、调查项目、作业区/分区边界、任务发布分派 | `org`、`workarea`、`taskplan`（及 `components/map`） | `org`、`workarea`、`taskplan` | 单位列表、项目列表、作业区/分区列表、任务列表 |
| **M8** | `feature-field-exec` | 地面走查 GPS 核验、现场观察采集、无人机架次、对照验收与统计导出 | `fieldexec`、`export`（及 `components/map`） | `fieldexec`、`export` | 观察记录列表、架次/验收列表 |
| **M9** | `feature-overview-classic` | 超管全局数据概览（双图+地图联动）、操作日志与接口配置（`/classic/**` 后端独占，前端仅挂入口） | `overview`、`audit` | `overview`、`audit`（及 `classic`） | 概览明细表、业务操作日志 |

## 4. 本地开发与协作命令

- 安装依赖：`npm install`
- 启动开发服务：`npm run dev`（支持通过 `vite.config.ts` 代理切换 Apifox Mock / 本地 Tomcat `8080`）
- 提交 PR 前本地自检（必须零报错）：`npm run lint` 且 `npm run build`
- 分支规范：禁止直接修改 `main`，每人从最新 `main` 切出与后端同名的 `feature-*` 分支开发，PR 冲突与对应修改人协商解决。
