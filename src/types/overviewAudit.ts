// 根据 M9 已实测 OpenAPI 契约定义，响应可空字段单独标记。
export interface M9OverviewOrganization {
  orgId: number
  orgName: string
}

export interface M9OverviewArea {
  areaId: number
  orgId: number
  areaName: string
  parentId: number | null
  adminRegion: string | null
}

export interface M9OverviewFilters {
  organizations: M9OverviewOrganization[]
  workAreas: M9OverviewArea[]
}

export interface M9OverviewSummary {
  speciesTotal: number
  surveySiteTotal: number
  plantSpecies: number
  workAreaTotal: number
  activeUserTotal: number
  organizationTotal: number
  taskTotal: number
  unidentifiedSampleTotal: number
  surveyLineTotal: number
  surveyPointTotal: number
  animalSpecies: number
  observationTotal: number
  unidentifiedObservationTotal: number
  sampleTotal: number
  droneSampleTotal: number
}

export interface M9OverviewTaskStat {
  total: number
  status: string
}

export interface M9OverviewTrend {
  statDate: string
  observationCount: number
  unidentifiedCount: number
}

export interface M9OverviewSampleTypeStat {
  sampleCount: number
  sampleType: string
  unidentifiedCount: number
}

export interface M9OverviewSpeciesStat {
  speciesId: number
  imageCount: number
  audioCount: number
  sampleCount: number
  speciesName: string
  bioType: string
  droneSampleCount: number
}

export interface M9OverviewMapPoint {
  areaId: number
  observationCount: number
  speciesCount: number
  parentId: number | null
  areaName: string
  adminRegion: string | null
  boundaryJson: string | null
  longitude: number | null
  latitude: number | null
}

export interface M9OverviewObservation {
  observationId: number
  orgId: number
  areaId: number
  speciesId: number | null
  quantity: number
  habitat: string | null
  orgName: string
  tentativeSpecies: string | null
  observeAt: string
  speciesName: string | null
  areaName: string
  status: string
  longitude: number | null
  latitude: number | null
}

export interface M9OverviewSample {
  sampleId: number
  fileId: number | null
  speciesId: number | null
  observationId: number | null
  fileSize: number | null
  collectedAt: string | null
  mediaCategory: string | null
  remark: string | null
  sampleType: string
  originalName: string | null
  createdAt: string | null
  speciesName: string | null
  sourceType: string | null
  accessScope: string | null
  droneLinked: 0 | 1
}

export interface M9OverviewObservationPage {
  records: M9OverviewObservation[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface M9OverviewSamplePage {
  records: M9OverviewSample[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface M9OverviewDashboard {
  startDate: string
  endDate: string
  generatedAt: string
  summary: M9OverviewSummary
  taskStatusStats: M9OverviewTaskStat[]
  observationTrend: M9OverviewTrend[]
  sampleTypeStats: M9OverviewSampleTypeStat[]
  speciesSampleStats: M9OverviewSpeciesStat[]
  mapPoints: M9OverviewMapPoint[]
  details: M9OverviewObservationPage
}

export interface OperationLog {
  id: number
  userId: number | null
  roleCode: string | null
  bizType: string
  bizId: number | null
  sourceOrgId: number | null
  targetOrgId: number | null
  createdAt: string | null
  isDeleted: number
  archivedBy: number | null
  archivedAt: string | null
  operation: string
  crossOrg: number | null
  result: "SUCCESS" | "PARTIAL" | "FAILURE"
  successCount: number | null
  failCount: number | null
  errorCode: string | null
  failureDetails: string | null
}

export interface BizHistory {
  id: number
  userId: number | null
  roleCode: string | null
  bizType: string
  bizId: number | null
  sourceOrgId: number | null
  targetOrgId: number | null
  createdAt: string | null
  isDeleted: number
  archivedBy: number | null
  archivedAt: string | null
  oldStatus: string | null
  newStatus: string | null
  reason: string | null
}

export interface ApiConfigView {
  apiName: string
  apiType: "IDENTIFY" | "AUDIO" | "QA"
  apiUrl: string | null
  modelName: string | null
  callMode: "MOCK" | "REAL"
  enabled: 0 | 1
  timeoutMs: number
  id: number
  hasApiKey: boolean
  createdAt: string | null
  updatedAt: string | null
  updatedBy: number | null
}

export type Query = Record<string, string | number | boolean | undefined | null>
export type AuditKind = "logs" | "biz-history"
export type AuditRow = OperationLog | BizHistory
export interface ApiConfigInput {
  apiName?: string
  apiType?: string
  apiUrl?: string
  modelName?: string
  apiKey?: string
  callMode?: string
  enabled?: number
  timeoutMs?: number
  clearApiKey?: boolean
}
