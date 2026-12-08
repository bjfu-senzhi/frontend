# M7 前端代码答辩指南

## 1. 先记住这一条主链

前端所有页面基本都遵循同一模式：

```text
React 页面状态
→ 调用 src/api/orgAreaPlan.ts
→ request.ts 发送 HTTP 请求
→ 后端返回统一 JSON
→ setState 更新页面
→ 表格、卡片、分页和提示自动刷新
```

不需要把每个页面完整背下来。

---

## 2. 入口文件

### `src/main.tsx`

React 从页面 `#root` 开始挂载 `App`。

### `src/App.tsx`

作用：

- `HashRouter` 提供路由。
- `TooltipProvider` 提供 shadcn/ui 提示。
- `AppRoutes` 汇总全组模块路由。
- `AuthProvider` 提供登录用户和角色状态。
- `Toaster` 显示成功、失败提示。

HashRouter 的地址形如：

```text
http://localhost:5173/#/field/orgs
```

使用 Hash 路由可以避免部署到 Tomcat 后刷新页面出现 404。

---

## 3. 路由文件

文件：`src/routes/modules/orgAreaPlan.tsx`

桌面端：

```text
/field/orgs
/field/projects
/field/areas
/field/tasks
```

移动端：

```text
/m/field/orgs
/m/field/projects
/m/field/areas
/m/field/tasks
```

带参数的路由：

```text
/field/areas/:id
/field/tasks/:id/plan
```

知识点：

- `Routes` 和 `Route` 声明路径。
- `Navigate` 做默认跳转。
- `useParams` 获取 URL 中的 id。

---

## 4. 页面框架

文件：

```text
src/layouts/DesktopLayout.tsx
src/layouts/MobileLayout.tsx
```

作用：

- 桌面端显示顶部导航。
- 移动端显示底部导航。
- 页面通过 React Router 的 `Outlet` 显示在布局内部。
- M7 路由文件只声明页面地址，不重复实现公共导航。

答辩说法：

> 桌面端和移动端共用页面与 API，公共布局由 M1 提供，M7 路由只注册自己的页面地址。

---

## 5. API 层

### `src/api/request.ts`

负责：

- 自动补 `/api`。
- `credentials: include` 携带 Session Cookie。
- 解析 `{ code, message, data }`。
- 自动抛出 `ApiError`。
- `toQuery` 生成查询参数。

### `src/api/orgAreaPlan.ts`

每个 function 代表一个接口：

```ts
listOrganizations()
createProject()
listWorkAreas()
publishTask()
reassignTask()
cancelTask()
```

答辩说法：

> 页面不直接写 fetch，API 层只负责 URL 和请求方法，统一请求层负责 Cookie、响应和异常。

---

## 6. React 状态

以单位页面为例，主要状态分四类：

### 查询条件

```ts
page
keyword
status
```

### 后端数据

```ts
result
loading
```

### 批量选择

```ts
selected
```

### 弹窗状态

```ts
editing
memberOrg
```

答辩说法：

> `useState` 保存页面运行时的数据；状态变化后 React 自动重新渲染界面。

---

## 7. 加载列表

单位页面的 `load()` 做了五步：

1. 设置 loading。
2. 调用 `listOrganizations()`。
3. 保存返回的分页结果。
4. 如果删除后当前页为空，则退回上一页。
5. 捕获错误并用 toast 显示。

答辩说法：

> 页面只负责传查询条件，分页和筛选由后端完成。

---

## 8. 分页和批量选择

分页数据来自：

```ts
result.records
result.total
result.page
result.totalPages
```

当前页全选：

```ts
rows.every((item) => selected.has(item.id))
```

批量删除：

```ts
await batchDeleteTasks({ ids: [...selected] })
```

成功后还会处理 `successCount`、`failCount` 和失败原因。

知识点：

- `Set` 保存选中的 ID。
- 切页或修改筛选时清空选中。
- 批量删除返回部分成功、部分失败。

---

## 9. 表单弹窗

新增和编辑共用一个 Dialog：

- 新增：`editing === null`
- 编辑：`editing` 是当前记录
- 关闭：`editing === undefined`

答辩说法：

> 页面用 `editing` 区分新增和编辑，避免写两个几乎相同的弹窗组件。

---

## 10. 任务发布按钮

文件：`src/pages/taskplan/TaskPlanPage.tsx`

```ts
await publishTask(task.id)
toast.success("任务已发布并通知执行人员")
await load()
```

流程：

```text
确认弹窗
→ 调用发布 API
→ 后端完成校验和事务
→ 成功提示
→ 重新加载任务列表
```

失败时显示后端 message，例如：

- “地面任务至少需要1个计划点”
- “计划点越出任务执行范围”
- “任务已被发布或状态发生变化”

---

## 11. 作业区边界页面

`WorkAreaPage` 中：

- 表单输入中心点、类型和 GeoJSON。
- `BoundaryPreview` 解析 GeoJSON 后绘制 SVG。
- 创建分区时传 `parentId`。
- 更新区域时传 `version`。

答辩说法：

> 前端负责输入和预览，真正的合法性、越界和自交校验由后端再次完成。

---

## 12. 最常问的 8 个前端问题

### 为什么使用 React？

用组件复用页面、表单和弹窗，用状态驱动页面更新。

### 什么是 `useState`？

保存页面状态，状态改变后 React 重新渲染。

### 什么是 `useEffect`？

页面加载、分页和筛选条件改变后执行异步请求。

### 为什么需要 `useCallback`？

避免每次渲染都创建新的加载函数，减少重复请求。

### `selected` 为什么用 Set？

适合做新增、删除和判断是否包含某个 ID。

### 为什么前端还要 loading？

请求期间显示占位内容，避免用户误以为页面没响应。

### 为什么切页后清空选择？

批量删除只能处理当前页面用户看见并确认的对象，避免误删其他页数据。

### 桌面和移动端是不是两套代码？

不是。共用页面和 API，只根据 `mobile` 参数切换表格或卡片布局。

---

## 13. 答辩演示顺序

1. 打开 `App.tsx`，说明 HashRouter 和路由入口。
2. 打开 `orgAreaPlan.tsx`，说明桌面和移动端路径。
3. 打开 `OrganizationPage.tsx`，说明状态、分页和批量选择。
4. 打开 `orgAreaPlan.ts`，说明页面如何调用 API。
5. 打开 `request.ts`，说明 Cookie、统一响应和异常。
6. 打开 `TaskPlanPage.tsx`，说明发布按钮和刷新列表。
7. 演示筛选、分页、勾选、发布和错误提示。

不要一上来解释 Tailwind 类名。老师问界面实现时，再说明使用了 Tailwind + shadcn/ui。
