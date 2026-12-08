import type { Dataset, Evidence, Filters, ReportPage, Revision } from '@/types/fieldReport'

const base = (import.meta.env.VITE_API_BASE_URL || './api').replace(/\/$/, '')

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(base + path, { credentials: 'include', ...init })
  if (!response.headers.get('content-type')?.includes('json')) {
    throw new Error('未收到森知 API 响应，请检查 Tomcat 地址或登录状态。')
  }
  const result = await response.json()
  if (!response.ok || result.code !== 200) throw new Error(result.message || '请求失败，请重试。')
  return result.data as T
}

export function params(filters: Filters, extra: Record<string, string | number> = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...filters, ...extra })) {
    if (String(value).trim()) search.set(key, String(value).trim())
  }
  return search.toString()
}
export const reportApi = {
  rows: (kind: Dataset, filters: Filters, page: number, size: number, signal: AbortSignal) =>
    request<ReportPage>('/field/reports/rows?' + params(filters, { kind, page, pageSize: size }), { signal }),
  summary: (filters: Filters, signal: AbortSignal) =>
    request<Record<string, number>>('/field/reports/summary?' + params(filters), { signal }),
  evidence: (taskId: string, signal: AbortSignal) =>
    request<Evidence>('/field/reports/tasks/' + taskId, { signal }),
  latest: (taskId: string, signal: AbortSignal) =>
    request<{ records: Revision[] }>('/field/acceptances?' + params({ taskId }, { pageSize: 1 }), { signal }),
  act: (path: string, body: object) => request('/field/acceptances/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }),
  async download(kind: Dataset, filters: Filters) {
    const response = await fetch(base + '/field/reports/csv?' + params(filters, { kind }), { credentials: 'include' })
    if (!response.ok || !response.headers.get('content-type')?.includes('text/csv')) {
      const error = await response.json().catch(() => null)
      throw new Error(error?.message || '导出失败，请检查权限或重新登录。')
    }
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = url
    link.download = '森知-' + kind.toLowerCase() + '.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  },
}
