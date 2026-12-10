import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { FieldHubView } from '@/routes/FieldHubView'
import { RequireRoles } from '@/routes/Guard'
import { ModulePlaceholder } from '@/routes/ModulePlaceholder'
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
      {
        path: '/overview',
        element: (
          <RequireRoles roles={['SUPER_ADMIN']}>
            <ModulePlaceholder
              moduleCode="M9 · 超管数据概览"
              branch="feature-overview-classic"
              title="超级管理员全局数据概览与审计"
              description="汇集平台全局运行指标、业务明细统计与操作审计日志"
            />
          </RequireRoles>
        ),
      },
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
      {
        path: '/m/overview',
        element: (
          <RequireRoles roles={['SUPER_ADMIN']} mobile>
            <ModulePlaceholder
              mobile
              moduleCode="M9 · 超管概览"
              branch="feature-overview-classic"
              title="移动端超管数据概览"
              description="全平台统计卡片与审计明细移动视图"
            />
          </RequireRoles>
        ),
      },
    ],
  },
]
