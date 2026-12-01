# 公共组件目录（`src/components/`）

本目录存放全站复用的基础 UI 组件与跨模块业务组件（当前仅建立目录结构与说明，暂未生成代码）。

## 子目录职责边界

- `ui/`（M1 统一安装维护）：`shadcn/ui` 原子组件（Button、Table、Dialog、Drawer、Checkbox、Tabs、Badge、Form 等）。
- `common/`（M1 牵头冻结维护）：全系统强制复用的统一表格、移动端卡片列表、批量删除确认与回执弹窗、媒体上传与模拟模式标识。
- `map/`（Leaflet WGS84 地图，M7/M8/M9 协同复用）：通用分布地图、作业区边界/分区编辑器与现场 GPS 核验地图。
- `species/`（M2 独占维护）：7 级生物分类目录树（桌面常驻三栏 + 移动抽屉目录）。
