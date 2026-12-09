export const datasets = {
  TASKS: '任务', SITES: '计划点位', GPS: '定位核验', OBSERVATIONS: '现场观察',
  SAMPLES: '媒体样本', SORTIES: '无人机架次', ACCEPTANCES: '验收历史',
} as const
export type Dataset = keyof typeof datasets
export type Row = Record<string, string | number | boolean | null>
export type Filters = Record<string, string>
export interface ReportPage {
  columns: Record<string, string>
  page: { records: Row[]; total: number; page: number; pageSize: number; totalPages: number }
}
export interface Evidence {
  id: number; name: string; version: string | null; executionType: string; status: string
  planJson: string | null; canReview: boolean; blockers: string[]; checks: Record<string, number>
}
export interface Revision { id: number; status: string; taskSnapshotVer: string | null }
