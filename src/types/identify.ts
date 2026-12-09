export type IdentifyType =
  | 'ANIMAL'
  | 'PLANT'
  | 'INDIVIDUAL'
  | 'DRONE_COUNT'
  | 'AUDIO'

export type IdentifyStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'

export type IdentifyEngine = 'MOCK' | 'REMOTE'

export const IDENTIFY_TYPE_LABELS: Record<IdentifyType, string> = {
  ANIMAL: '动物识别',
  PLANT: '植物识别',
  INDIVIDUAL: '个体比对',
  DRONE_COUNT: '无人机计数',
  AUDIO: '声音辨识',
}

export const IDENTIFY_STATUS_LABELS: Record<IdentifyStatus, string> = {
  PENDING: '排队中',
  PROCESSING: '识别中',
  SUCCESS: '识别成功',
  FAILED: '识别失败',
}

export const IDENTIFY_ENGINE_LABELS: Record<IdentifyEngine, string> = {
  MOCK: '本地模拟',
  REMOTE: '外部接口',
}

export interface IdentifyResultVO {
  id: number
  rankNo: number
  speciesId?: number | null
  speciesName?: string | null
  latinName?: string | null
  score: number
  bboxJson?: string | null
  individualCode?: string | null
}

export interface IdentifyTaskVO {
  id: number
  userId: number
  fileId: number
  identifyType: IdentifyType
  identifyTypeName: string
  status: IdentifyStatus
  statusName: string
  engine: IdentifyEngine
  engineName: string
  mockFlag: boolean
  targetCount?: number | null
  retryOfTaskId?: number | null
  errorMsg?: string | null
  startedAt?: string | null
  finishedAt?: string | null
  createdAt?: string | null
  results: IdentifyResultVO[]
}

export interface IdentifyTaskQuery {
  page?: number
  pageSize?: number
  identifyType?: IdentifyType
  status?: IdentifyStatus
  fileId?: number
  mineOnly?: boolean
}

export interface IdentifyCreatePayload {
  fileId: number
  identifyType: IdentifyType
  targetCount?: number
  simulateFail?: boolean
}
