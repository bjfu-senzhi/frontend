import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { IdentifyPage } from '@/pages/identify/IdentifyPage'
import { SampleCenterPage } from '@/pages/sample/SampleCenterPage'
import { RequireAuth } from '@/routes/Guard'

export const identifySampleRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      {
        path: '/identify',
        element: (
          <RequireAuth>
            <IdentifyPage />
          </RequireAuth>
        ),
      },
      {
        path: '/identify/audio',
        element: (
          <RequireAuth>
            <IdentifyPage mode="AUDIO" />
          </RequireAuth>
        ),
      },
      {
        path: '/samples',
        element: (
          <RequireAuth>
            <SampleCenterPage />
          </RequireAuth>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      {
        path: '/m/identify',
        element: (
          <RequireAuth mobile>
            <IdentifyPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/identify/audio',
        element: (
          <RequireAuth mobile>
            <IdentifyPage mode="AUDIO" mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/samples',
        element: (
          <RequireAuth mobile>
            <SampleCenterPage mobile />
          </RequireAuth>
        ),
      },
    ],
  },
]
