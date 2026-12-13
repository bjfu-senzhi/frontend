import { request, toQuery } from '@/api/request'
import type { BatchDeleteResult, PageResult } from '@/types/common'
import type { ApiConfigInput, ApiConfigView, AuditKind, AuditRow, M9OverviewDashboard, M9OverviewFilters, M9OverviewSample, Query } from '@/types/overviewAudit'

// 公共 request 已自动添加 /api 前缀、Session Cookie 和权限异常处理。
export const overview = (q: Query) => request<M9OverviewDashboard>(`/admin/overview${toQuery(q)}`)
export const overviewFilters = (orgId?: string) => request<M9OverviewFilters>(`/admin/overview/filters${toQuery({ orgId })}`)
export const overviewSamples = (id: number, q: Query) => request<PageResult<M9OverviewSample>>(`/admin/overview/species/${id}/samples${toQuery(q)}`)
export const auditList = (kind: AuditKind, q: Query) => request<PageResult<AuditRow>>(`/admin/${kind}${toQuery(q)}`)
export const auditDetail = (kind: AuditKind, id: number) => request<AuditRow>(`/admin/${kind}/${id}`)
export const archiveAudit = (kind: AuditKind, ids: number[], reason: string) => request<BatchDeleteResult>(`/admin/${kind}/batch-archive`, { method: 'POST', body: JSON.stringify({ ids, reason }) })
export const configList = (q: Query) => request<PageResult<ApiConfigView>>(`/admin/api-configs${toQuery(q)}`)
export const configDetail = (id: number) => request<ApiConfigView>(`/admin/api-configs/${id}`)
export const saveConfig = (id: number | null, body: ApiConfigInput) => request<ApiConfigView>(`/admin/api-configs${id === null ? '' : `/${id}`}`, { method: id === null ? 'POST' : 'PUT', body: JSON.stringify(body) })
export const deleteConfig = (id: number) => request<null>(`/admin/api-configs/${id}`, { method: 'DELETE' })
