# M9 前端集中开发（桌面 Web + 移动 H5）

## 基础版本与安装

基于 bjfu-senzhi/frontend main 的现有 React + TypeScript + Vite 基座；复用 request、RequireRoles、DesktopLayout、MobileLayout、UnifiedDataTable、MobileCardList。仅在 placeholders.tsx 中替换原有 M9 占位路由，其余为 M9 新增文件。不修改 package.json、公共 API 客户端、全局布局或其他成员业务页面。

在干净的个人分支 feature-overview-classic（基于最新 main）应用补丁，先 git apply --check。若冲突停止，不强制覆盖。运行 npm ci、npm run lint、npm run build。开发期 Windows CMD 设置 `set "VITE_API_PROXY_TARGET=http://127.0.0.1:2008/senzhi"`，再 `npm run dev -- --host 127.0.0.1`。浏览器访问 http://127.0.0.1:5173/#/login，使用原有超管账号。无需重新部署 Java 后端。

## 页面与验收

- `/#/overview`、`/#/m/overview`：统计卡片、任务条形图、观察趋势折线图、样本图、数据库坐标/GeoJSON 区域轮廓、缩放、点位/区域提示、点击筛选；日期、单位、作业区、类别筛选；观察明细服务端分页。只读统计不提供删除。父区 302 与北区 3021（单位 101）可验证无人机样本 1；待鉴定图像数量下钻可查看样本 3004。下钻使用 M9 自己的接口与路由，保留筛选条件；不修改 M4 样本中心。
- `/#/admin/logs`、`/#/m/admin/logs`：操作日志及业务状态历史切换；按用户、业务类型、对象 ID、时间过滤，详情，单条/批量归档，包含归档查询，真实成功失败反馈。归档固定原因 ADMIN_ARCHIVE（后端约定）。验收用 TASK 405 查看 CREATE/CANCEL 和 DRAFT→CANCELLED；不要归档关键验收记录，使用独立测试记录。
- `/#/admin/api-config`、`/#/m/admin/api-config`：分页、筛选、新增、编辑、启停、逻辑删除、批量逐条删除及结果；只显示 hasApiKey，密钥输入不回显旧值、不存入浏览器。使用独立测试配置，勿停用或删除 QA 2。REAL 配置可维护但当前后端没有真实适配器，明确提示。无未删除配置时默认 MOCK；同类型配置优先启用、再按更新时间及 ID 选择。
- `经典 Java Web` 链接：直接访问配置的 Tomcat 上下文 `/classic/observations`。开发时用 127.0.0.1 同一主机访问，确保 Cookie 可用。实际发布路径和 Android WebView 的宿主由小组统一部署配置。
- 移动 H5 使用现有 MobileLayout 的底部导航和公共卡片列表。用 360px、390px 实测，另需在小组 Android 容器运行；本补丁不含 Android 工程。

## 边界与验证

地图是数据库坐标和 Polygon/MultiPolygon 轮廓的本地 WGS84 示意地理图，不使用第三方底图；非 GeoJSON 边界使用中心点显示。无地图坐标时明确提示。样本预览依赖后端文件真实存在，种子记录可能没有实体文件。公开首页聚合 API 已由 M9 提供，首页 UI 属于 M1；不改 M1 页面。后端未提供的社区/专家待办汇总不伪造显示。所有管理路由要求 SUPER_ADMIN。

已进行 TypeScript 5.8 静态检查（使用依据最新公共接口签名编写的声明桩，非完整依赖环境）和 Git 补丁应用检查。实际 npm 构建、lint、浏览器及移动容器运行仍需本地验证；不将离线检查当作实测。
