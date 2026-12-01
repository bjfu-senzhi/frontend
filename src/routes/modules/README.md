# 9 人分模块路由目录（`src/routes/modules/`）

本目录存放 M1–M9 各自模块的路由配置，每人只增改自己对应的路由文件（当前仅建立目录结构与说明，暂未生成代码）。

## 文件与前缀约定

- **一人一文件**：`auth.tsx`（M1）、`species.tsx`（M2）、`kgQa.tsx`（M3）、`identifySample.tsx`（M4）、`communityNotify.tsx`（M5）、`expert.tsx`（M6）、`orgAreaPlan.tsx`（M7）、`fieldExec.tsx`（M8）、`overviewAudit.tsx`（M9）。
- **双端路由前缀**：同一路由文件同时导出桌面端（`/` 前缀）与移动端（`/m/` 前缀）页面路由，配合 `Guard.tsx` 声明所需角色权限。
