import type { RouteObject } from 'react-router-dom'

import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import QaChatPage from '@/pages/qa/QaChatPage'
import QaHistoryPage from '@/pages/qa/QaHistoryPage'
import { RequireAuth } from '@/routes/Guard'
import { KgGraphRoute } from '@/routes/KgGraphRoute'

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
            <KgGraphRoute />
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
          <RequireAuth mobile>
            <KgGraphRoute mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/qa',
        element: (
          <RequireAuth mobile>
            <QaChatPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/qa/history',
        element: (
          <RequireAuth mobile>
            <QaHistoryPage mobile />
          </RequireAuth>
        ),
      },
    ],
  },
]

export default kgQaRoutes
