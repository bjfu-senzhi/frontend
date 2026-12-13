import type { RouteObject } from 'react-router-dom'
import { RequireRoles } from '@/routes/Guard'
import { OverviewPage } from '@/pages/overview/OverviewPage'
import { OverviewSamplesPage } from '@/pages/overview/OverviewSamplesPage'
import { AuditPage } from '@/pages/audit/AuditPage'
import { ApiConfigPage } from '@/pages/audit/ApiConfigPage'

// 由既有 DesktopLayout / MobileLayout 路由组注册；所有 M9 管理页面仅超管可访问。

export function overviewAuditRoutes(mobile=false): RouteObject[] {
  const p=mobile?'/m':''
  return [
    {path:`${p}/overview`,element:<RequireRoles roles={['SUPER_ADMIN']} mobile={mobile}><OverviewPage mobile={mobile}/></RequireRoles>},
    {path:`${p}/overview/samples/:speciesId`,element:<RequireRoles roles={['SUPER_ADMIN']} mobile={mobile}><OverviewSamplesPage mobile={mobile}/></RequireRoles>},
    {path:`${p}/admin/logs`,element:<RequireRoles roles={['SUPER_ADMIN']} mobile={mobile}><AuditPage mobile={mobile}/></RequireRoles>},
    {path:`${p}/admin/api-config`,element:<RequireRoles roles={['SUPER_ADMIN']} mobile={mobile}><ApiConfigPage mobile={mobile}/></RequireRoles>},
  ]
}
