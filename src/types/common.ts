export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface PageResult<T> {
  records: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface BatchDeleteRequest {
  ids: number[]
  reason?: string
}

export interface BatchDeleteFailure {
  id: number
  name?: string
  reason: string
}

export interface BatchDeleteResult {
  successCount: number
  failCount: number
  failures: BatchDeleteFailure[]
}

export type RoleCode =
  | 'SUPER_ADMIN'
  | 'SYS_ADMIN'
  | 'ORG_ADMIN'
  | 'FIELD_WORKER'
  | 'EXPERT'
  | 'USER'

export const ROLE_LABELS: Record<RoleCode, string> = {
  SUPER_ADMIN: '超级管理员',
  SYS_ADMIN: '系统管理员',
  ORG_ADMIN: '单位管理者',
  FIELD_WORKER: '外业人员',
  EXPERT: '领域专家',
  USER: '普通用户',
}

export type DataScope = 'ALL' | 'PLATFORM' | 'ORG' | 'ASSIGNED' | 'SELF'

export type FileAccessScope = 'PUBLIC' | 'ORG' | 'PRIVATE'

export type MediaCategory = 'IMAGE' | 'AUDIO' | 'DOC' | 'OTHER'

export interface FileMetadataVO {
  id: number
  originalName: string
  storedName?: string | null
  contentType: string
  fileSize: number
  mediaCategory: MediaCategory
  sha256?: string | null
  uploaderId?: number
  uploaderName?: string | null
  orgId?: number | null
  accessScope: FileAccessScope
  bizType?: string | null
  bizId?: number | null
  createdAt?: string | null
  previewUrl?: string | null
  downloadUrl?: string | null
}
