# TypeScript 类型定义目录（`src/types/`）

本目录存放公共契约类型与各业务模块数据结构定义（当前仅建立目录结构与说明，暂未生成代码）。

## 目录约定

- **公共基础类型（M1 维护）**：`common.ts` 定义统一响应体 `ApiResponse<T>`、统一服务端分页 `PageResult<T>`、统一批量删除回执 `BatchDeleteResult`（含 `successCount`、`failCount` 及失败明细原因）、6 类角色枚举 `RoleCode` 与通用状态枚举。
- **分模块类型文件**：与 `src/api/` 一一对应（如 `auth.ts`、`species.ts`、`kgQa.ts`、`identifySample.ts`、`communityNotify.ts`、`expert.ts`、`orgAreaPlan.ts`、`fieldExec.ts`、`overviewAudit.ts`），各模块仅维护各自类型文件。
- **类型约束**：严格遵守 TypeScript 类型检查，禁止滥用 `any`。
