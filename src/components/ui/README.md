# `shadcn/ui` 基础组件目录（`src/components/ui/`）

本目录由 **M1（组长）** 统一初始化并维护 `shadcn/ui`（Tailwind CSS v4 + Base UI / `base-nova` 风格 + `lucide-react` 图标）基础组件。

## 已安装的基础组件（共 20 个）

- **表单与输入**：`button`、`input`、`textarea`、`label`、`checkbox`、`select`
- **布局与展示**：`card`、`badge`、`table`、`tabs`、`separator`、`skeleton`、`alert`、`avatar`
- **浮层与交互反馈**：`dialog`、`alert-dialog`、`sheet`、`dropdown-menu`、`tooltip`、`sonner`

## 协作约定

- 优先复用本目录下的标准 UI 原语，保证桌面端与移动端视觉风格统一。
- 如需引入新的 `shadcn/ui` 组件，请先告知 M1 统一在基座分支执行以下命令添加，避免多人同时修改 `package.json` 或 `components.json` 导致冲突：

```powershell
npx shadcn@latest add <component-name>
```
