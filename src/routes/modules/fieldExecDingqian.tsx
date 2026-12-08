import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { GpsCheckPage } from '@/pages/fieldexec/GpsCheckPage'
import { ObservationPage } from '@/pages/fieldexec/ObservationPage'
import { DroneSortiePage } from '@/pages/fieldexec/DroneSortiePage'
import { RequireAuth } from '@/routes/Guard'

// M8 现场执行——丁淇安负责的半边：GPS 核验、现场采集、无人机架次。
// 独立路由文件，不修改李海波的 fieldExec.tsx（验收/导出），两者零重叠。
export const fieldExecDingqianRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      {
        path: '/field/gps-check',
        element: (
          <RequireAuth>
            <GpsCheckPage />
          </RequireAuth>
        ),
      },
      {
        path: '/field/observations',
        element: (
          <RequireAuth>
            <ObservationPage />
          </RequireAuth>
        ),
      },
      {
        path: '/field/drone',
        element: (
          <RequireAuth>
            <DroneSortiePage />
          </RequireAuth>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      {
        path: '/m/field/gps-check',
        element: (
          <RequireAuth mobile>
            <GpsCheckPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/observations',
        element: (
          <RequireAuth mobile>
            <ObservationPage mobile />
          </RequireAuth>
        ),
      },
      {
        path: '/m/field/drone',
        element: (
          <RequireAuth mobile>
            <DroneSortiePage mobile />
          </RequireAuth>
        ),
      },
    ],
  },
]
