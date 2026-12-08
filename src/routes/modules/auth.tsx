import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { AdminUsersPage } from '@/pages/auth/AdminUsersPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ProfilePage } from '@/pages/auth/ProfilePage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { RegisterProfilePage } from '@/pages/auth/RegisterProfilePage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { HomePage } from '@/pages/home/HomePage'
import { WorkspacePage } from '@/pages/home/WorkspacePage'
import { RequireAuth, RequireRoles } from '@/routes/Guard'

export const authRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/home', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/register/profile', element: <RegisterProfilePage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      {
        path: '/profile',
        element: (
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        ),
      },
      {
        path: '/admin/users',
        element: (
          <RequireRoles roles={['SUPER_ADMIN', 'SYS_ADMIN']}>
            <AdminUsersPage />
          </RequireRoles>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      { path: '/m', element: <HomePage mobile /> },
      { path: '/m/home', element: <HomePage mobile /> },
      { path: '/m/workspace', element: <WorkspacePage /> },
      { path: '/m/login', element: <LoginPage mobile /> },
      { path: '/m/register', element: <RegisterPage mobile /> },
      { path: '/m/register/profile', element: <RegisterProfilePage mobile /> },
      { path: '/m/reset-password', element: <ResetPasswordPage mobile /> },
      {
        path: '/m/profile',
        element: (
          <RequireAuth mobile>
            <ProfilePage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/admin/users',
        element: (
          <RequireRoles roles={['SUPER_ADMIN', 'SYS_ADMIN']} mobile>
            <AdminUsersPage mobile />
          </RequireRoles>
        ),
      },
    ],
  },
]
