import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { OrganizationPage } from '@/pages/org/OrganizationPage'
import { ProjectPage } from '@/pages/org/ProjectPage'
import { TaskPlanPage } from '@/pages/taskplan/TaskPlanPage'
import { WorkAreaPage } from '@/pages/workarea/WorkAreaPage'
import { RequireAuth } from '@/routes/Guard'
import {
  AreaDetailRoute,
  TaskPlanDetailRoute,
} from '@/routes/OrgAreaPlanRouteComponents'

/**
 * M7 路由。
 *
 * <p>这里只声明“哪个 URL 显示哪个页面”。公共布局、登录守卫和统一导航
 * 使用主分支的 DesktopLayout、MobileLayout 和 RequireAuth。</p>
 */
export const orgAreaPlanRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      {
        path: '/field/orgs',
        element: (
          <RequireAuth>
            <OrganizationPage />
          </RequireAuth>
        ),
      },
      {
        path: '/field/projects',
        element: (
          <RequireAuth>
            <ProjectPage />
          </RequireAuth>
        ),
      },
      {
        path: '/field/areas',
        element: (
          <RequireAuth>
            <WorkAreaPage />
          </RequireAuth>
        ),
      },
      {
        path: '/field/areas/:id',
        element: (
          <RequireAuth>
            <AreaDetailRoute />
          </RequireAuth>
        ),
      },
      {
        path: '/field/tasks',
        element: (
          <RequireAuth>
            <TaskPlanPage />
          </RequireAuth>
        ),
      },
      {
        path: '/field/tasks/:id/plan',
        element: (
          <RequireAuth>
            <TaskPlanDetailRoute edit />
          </RequireAuth>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      {
        path: '/m/field/orgs',
        element: (
          <RequireAuth mobile>
            <OrganizationPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/projects',
        element: (
          <RequireAuth mobile>
            <ProjectPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/areas',
        element: (
          <RequireAuth mobile>
            <WorkAreaPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/areas/:id',
        element: (
          <RequireAuth mobile>
            <AreaDetailRoute mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/tasks',
        element: (
          <RequireAuth mobile>
            <TaskPlanPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/tasks/:id/plan',
        element: (
          <RequireAuth mobile>
            <TaskPlanDetailRoute mobile edit />
          </RequireAuth>
        ),
      },
    ],
  },
]
