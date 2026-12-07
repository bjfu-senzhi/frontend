import type { RouteObject } from 'react-router-dom'

import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import KgGraphPage from '@/pages/knowledge/KgGraphPage'
import QaChatPage from '@/pages/qa/QaChatPage'
import QaHistoryPage from '@/pages/qa/QaHistoryPage'
import { RequireAuth } from '@/routes/Guard'

/**
 * M3 模块路由（知识关系图谱 + 知道问答）
 *
 * 约定（见 src/routes/modules/README.md 与 M1 的 index.tsx）：
 * - 一人一文件，导出 RouteObject[]，由 M1 在 routes/index.tsx 中展开；
 * - 桌面端挂在 DesktopLayout 下，移动端挂在 MobileLayout 下；
 * - 需要登录的页面用 RequireAuth 包一层，角色守卫由 M1 的 Guard 提供。
 */
export const kgQaRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      {
        path: '/knowledge',
        element: (
          <RequireAuth>
            <KgGraphPage />
          </RequireAuth>
        ),
      },
      {
        path: '/qa',
        element: (
          <RequireAuth>
            <QaChatPage />
          </RequireAuth>
        ),
      },
      {
        path: '/qa/history',
        element: (
          <RequireAuth>
            <QaHistoryPage />
          </RequireAuth>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      {
        path: '/m/knowledge',
        element: (
          <RequireAuth>
            <KgGraphPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/qa',
        element: (
          <RequireAuth>
            <QaChatPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/qa/history',
        element: (
          <RequireAuth>
            <QaHistoryPage />
          </RequireAuth>
        ),
      },
    ],
  },
]

export default kgQaRoutes
