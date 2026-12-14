import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { FieldHubView } from '@/routes/FieldHubView'
import { overviewAuditRoutes } from './overviewAudit'
import { fieldExecRoutes } from './fieldExec'

export const placeholderRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      {
        path: '/field',
        element: <FieldHubView />,
      },
      ...fieldExecRoutes(),
      ...overviewAuditRoutes(),
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      {
        path: '/m/field',
        element: <FieldHubView mobile />,
      },
      ...fieldExecRoutes(true),
      ...overviewAuditRoutes(true),
    ],
  },
]
