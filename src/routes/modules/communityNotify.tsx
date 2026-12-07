import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { CommunityPage } from '@/pages/community/CommunityPage'
import { MyPostsPage } from '@/pages/community/MyPostsPage'
import { ReportsPage } from '@/pages/community/ReportsPage'
import { ReviewPage } from '@/pages/community/ReviewPage'
import { NotificationsPage } from '@/pages/notification/NotificationsPage'
import { RequireAuth, RequireRoles } from '@/routes/Guard'
import { PostDetailRoute } from '@/routes/PostDetailRoute'

export const communityNotifyRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      { path: '/community', element: <CommunityPage /> },
      { path: '/community/:id', element: <PostDetailRoute /> },
      {
        path: '/community/mine',
        element: (
          <RequireAuth>
            <MyPostsPage />
          </RequireAuth>
        ),
      },
      {
        path: '/community/admin/reviews',
        element: (
          <RequireRoles roles={['SUPER_ADMIN', 'SYS_ADMIN']}>
            <ReviewPage />
          </RequireRoles>
        ),
      },
      {
        path: '/community/admin/reports',
        element: (
          <RequireRoles roles={['SUPER_ADMIN', 'SYS_ADMIN']}>
            <ReportsPage />
          </RequireRoles>
        ),
      },
      {
        path: '/notifications',
        element: (
          <RequireAuth>
            <NotificationsPage />
          </RequireAuth>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      { path: '/m/community', element: <CommunityPage mobile /> },
      { path: '/m/community/:id', element: <PostDetailRoute mobile /> },
      {
        path: '/m/community/mine',
        element: (
          <RequireAuth mobile>
            <MyPostsPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/community/admin/reviews',
        element: (
          <RequireRoles roles={['SUPER_ADMIN', 'SYS_ADMIN']} mobile>
            <ReviewPage mobile />
          </RequireRoles>
        ),
      },
      {
        path: '/m/community/admin/reports',
        element: (
          <RequireRoles roles={['SUPER_ADMIN', 'SYS_ADMIN']} mobile>
            <ReportsPage />
          </RequireRoles>
        ),
      },
      {
        path: '/m/notifications',
        element: (
          <RequireAuth mobile>
            <NotificationsPage mobile />
          </RequireAuth>
        ),
      },
    ],
  },
]
