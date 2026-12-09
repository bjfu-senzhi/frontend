import {
  getApiFileDownloadUrl,
  getApiFilePreviewUrl,
  request,
  toQuery,
} from '@/api/request'
import type { BindFileRelationPayload } from '@/types/auth'
import type { FileAccessScope, FileMetadataVO } from '@/types/common'

export function uploadFile(
  file: File,
  accessScope: FileAccessScope = 'PRIVATE',
  orgId?: number,
) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('accessScope', accessScope)
  if (orgId !== undefined) {
    formData.append('orgId', String(orgId))
  }

  return request<FileMetadataVO>('/files/upload', {
    method: 'POST',
    body: formData,
  })
}

export function getFileMetadata(id: number) {
  return request<FileMetadataVO>(`/files/${id}`)
}

export function getFileDownloadUrl(id: number): string {
  return getApiFileDownloadUrl(id)
}

export function getFilePreviewUrl(id: number): string {
  return getApiFilePreviewUrl(id)
}

export function deleteFile(id: number) {
  return request<void>(`/files/${id}`, {
    method: 'DELETE',
  })
}

export function bindFileRelation(
  fileId: number,
  payload: BindFileRelationPayload,
) {
  return request<FileMetadataVO>(`/files/${fileId}/relations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listFilesByBiz(bizType: string, bizId: number) {
  return request<FileMetadataVO[]>(
    `/files${toQuery({ bizType, bizId })}`,
  )
}
