# 统一接口封装目录（`src/api/`）

本目录存放全局 HTTP 客户端与 9 人分模块后端 API 调用文件（当前仅建立目录结构与说明，暂未生成代码）。

## 职责与分工约定

- **公共客户端（M1 冻结维护）**：`request.ts` 统一封装 `axios` 实例：
  - 默认开启 `withCredentials: true`，配合后端 `HttpSession` 登录态；
  - 统一响应拦截：遇到 `401` 清理登录状态并跳转登录页；遇到 `403` 给出明确权限提示；
  - 开发期配合 `vite.config.ts` 代理在 **Apifox Mock** 与 **本地 Tomcat（`8080`）** 之间切换。
- **9 人分模块接口文件**：
  - `auth.ts`（M1）｜`species.ts`（M2）｜`kgQa.ts`（M3）｜`identifySample.ts`（M4）｜`communityNotify.ts`（M5）
  - `expert.ts`（M6）｜`orgAreaPlan.ts`（M7）｜`fieldExec.ts`（M8）｜`overviewAudit.ts`（M9）
- **协同红线**：严禁桌面端与移动端复制两套接口逻辑；所有 URL、请求参数、返回字段与状态枚举严格以团队 Apifox 文档为准。
