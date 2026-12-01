# 公共 React Hooks 目录（`src/hooks/`）

本目录由 **M1（组长）** 牵头维护跨模块复用的自定义 Hooks（当前仅建立目录结构与说明，暂未生成代码）。

## 拟包含能力

- **登录态与权限判断**：`useAuth` / `usePermission`（基于当前角色与数据归属控制按钮可见与禁用状态）。
- **视口与移动端适配**：`useViewport`（辅助 `360px` / `390px` 移动端卡片与抽屉交互）。
- **Android 容器桥接**：`useGeoLocation` / `useNativeUpload`（统一对接 `window.AndroidBridge` 并提供普通浏览器降级）。
- **统一列表状态**：服务端分页、筛选变更/翻页自动清空勾选、末页全部删除后自动回退至上一有效页的通用钩子。
