# M2 · 生物分类树与物种图鉴（`pages/species/`）

- **归属模块**：M2（分支 `feature-species`），负责人：胡洪瑞（241002411）
- **对应后端**：`edu.bjfu.senzhi.backend.module.species`（M2 已合并入 main）
- **依赖**：M1 底座（`src/api/request.ts`、`src/stores/authStore.tsx`、`src/routes/Guard.tsx`）

## 页面与路由

| 桌面端路由 | 移动端路由 | 组件 | 访问级别 |
| --- | --- | --- | --- |
| `/species`（支持 `?keyword=`、`?taxonId=`） | `/m/species` | `SpeciesListPage` 三栏物种页（桌面）/卡片列表（移动）：分类目录联动、检索、分页、复选与批量删除 | 公开 |
| `/species/:id` | `/m/species/:id` | `SpeciesDetailPage` 详情、收藏、修订申请、修订记录、相关样本与跨模块入口 | 公开 |
| `/species/new`、`/species/:id/edit` | `/m/species/new`、`/m/species/:id/edit` | `SpeciesFormPage` 新增/编辑物种 | 超管、系统管理员、专家 |
| `/tree` | `/m/tree` | `TaxonTreePage` 七级分类树（展开/折叠、搜索高亮、节点详情） | 公开 |
| `/favorites` | `/m/favorites` | `FavoritesPage` 我的收藏 | 需登录 |
| `/revisions` | — | `RevisionListPage` 资料修订审核（通过/驳回） | 超管、系统管理员 |

路由统一在 `src/routes/modules/species.tsx` 注册，并在 `src/routes/index.tsx` 中位于 `placeholderRoutes` 之前；`placeholders.tsx` 中原 `/species`、`/m/species` 占位已移除。

## 代码结构

- `src/types/species.ts`：`Taxon`/`Species`/`SpeciesRevision` 等类型与保护级别、修订状态常量
- `src/api/species.ts`：基于 `request()` 的接口封装（统一 `{code,message,data}`，code=200）
- `src/components/species/TaxonTreePanel.tsx`：可复用分类目录树（搜索、展开/折叠、选中高亮、sessionStorage 持久化）
- `src/pages/species/*.tsx`：六个页面组件
- `src/routes/modules/species.tsx`：路由与角色守卫（`RequireAuth` / `RequireRoles`）

## 列表与移动端规范

- 桌面端 `/species` 为「全局功能树—生物分类目录—列表」三栏；点分类节点把 `taxonId` 写入 URL，列表按该节点及全部后代筛选。
- 所有账号均可勾选；无删除权限时批量删除按钮禁用并说明原因；批删弹窗展示对象类型、数量、影响说明与删除原因，回执含失败明细。
- 每页条数可调（10/20/50）；切页或改筛选清空勾选并 toast 提示；删除末页记录后回到有效页。
- 移动端使用 `MobileCardList` 卡片列表（360/390px 验证），不使用桌面宽表。

## 关键接口（前缀 `/api`）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/taxa/tree` | 分类树（含 path、speciesCount、属级 speciesList） |
| GET | `/taxa` | 扁平分类节点（筛选下拉） |
| GET | `/species` | 物种分页：keyword/taxonId/status/page/pageSize |
| GET | `/species/{id}` | 物种详情（浏览量自增，返回 favorited） |
| POST/PUT/DELETE | `/species`、`/species/{id}` | 物种增改删（超管/管理员/专家；删除仅管理员） |
| POST | `/species/batch-delete` | 批量删除（仅管理员） |
| GET | `/species/taxa/options` | 可选「属」级节点 |
| POST | `/species/{id}/favorite` | 收藏/取消收藏，返回最新状态 |
| GET | `/species/favorites/mine` | 我的收藏 |
| POST | `/species/revisions` | 提交资料修订（需登录） |
| GET | `/species/{id}/revisions` | 某物种修订记录 |
| GET | `/species/revisions` | 修订分页列表（管理员） |
| POST | `/species/revisions/{id}/review` | 审核通过/驳回（管理员） |

## 本地运行

后端 Tomcat 端口 2008（context `/backend-1.0-SNAPSHOT`），前端 5173：

```bash
cd D:/Ideaprojects/senzhi-frontend-repo
VITE_API_PROXY_TARGET=http://localhost:2008/backend-1.0-SNAPSHOT npm run dev
```

`vite.config.ts` 将 `/api` 代理到 `VITE_API_PROXY_TARGET`（默认 8080，需覆盖为 2008 的 context）。

> **登录态联调注意**：Tomcat 默认把 `JSESSIONID` 的 Path 设为应用 context（`/backend-1.0-SNAPSHOT`），浏览器不会把它带到 5173 的 `/api/**` 请求上，表现为「登录成功但立刻 401」。本地解决：在 `conf/Catalina/localhost/backend-1.0-SNAPSHOT.xml` 写 `<Context docBase="backend-1.0-SNAPSHOT" sessionCookiePath="/" />` 后重启；或把 war 直接部署为 ROOT。全局解决需 M1 在打包配置里统一 `sessionCookiePath="/"`。
