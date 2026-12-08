export type SampleType = 'IMAGE' | 'AUDIO'

export type SampleSource = 'UPLOAD' | 'IDENTIFY' | 'OBSERVATION'

export const SAMPLE_TYPE_LABELS: Record<SampleType, string> = {
  IMAGE: '图像',
  AUDIO: '音频',
}

export const SAMPLE_SOURCE_LABELS: Record<SampleSource, string> = {
  UPLOAD: '直接上传',
  IDENTIFY: '识别转存',
  OBSERVATION: '现场观察',
}

export interface SampleVO {
  id: number
  speciesId?: number | null
  speciesName?: string | null
  fileId: number
  sampleType: SampleType
  sampleTypeName: string
  sourceType: SampleSource
  sourceTypeName: string
  identifyTaskId?: number | null
  observationId?: number | null
  observerId?: number | null
  collectedAt?: string | null
  remark?: string | null
  createdBy?: number | null
  createdAt?: string | null
  pending: boolean
}

export interface SampleQuery {
  page?: number
  pageSize?: number
  sampleType?: SampleType
  sourceType?: SampleSource
  speciesId?: number
  pendingOnly?: boolean
  observerId?: number
  keyword?: string
}

export interface SampleCreatePayload {
  fileId: number
  speciesId?: number
  sampleType: SampleType
  sourceType?: SampleSource
  identifyTaskId?: number
  observationId?: number
  observerId?: number
  collectedAt?: string
  remark?: string
}

export interface SpeciesSampleStatVO {
  speciesId?: number | null
  speciesName?: string | null
  imageCount: number
  audioCount: number
  totalCount: number
}

export interface SampleStatsVO {
  totalCount: number
  imageCount: number
  audioCount: number
  pendingCount: number
  speciesStats: SpeciesSampleStatVO[]
}
