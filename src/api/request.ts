import type { ApiResponse } from '@/types/common'

export type RequestOptions = RequestInit & {
  silentAuth?: boolean
}

export interface AuthEventDetail {
  path: string
  message: string
}

export class ApiError extends Error {
  readonly code: number
  readonly status: number

  constructor(message: string, code: number, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

function isEnvelope<T>(value: unknown): value is ApiResponse<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof (value as { code: unknown }).code === 'number' &&
    'message' in value
  )
}

function dispatchAuthEvent(
  eventName: 'auth:unauthorized' | 'auth:forbidden',
  detail: AuthEventDetail,
) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<AuthEventDetail>(eventName, { detail }))
  }
}

export async function request<T>(
  path: string,
  init: RequestOptions = {},
): Promise<T> {
  const { silentAuth = false, headers: initHeaders, ...restInit } = init
  const isFormData =
    typeof FormData !== 'undefined' && restInit.body instanceof FormData

  const headers = new Headers(initHeaders)
  if (isFormData) {
    headers.delete('Content-Type')
  } else if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`/api${path}`, {
    ...restInit,
    credentials: 'include',
    headers,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const rawText = await response.text()
  let payload: unknown = undefined

  if (rawText.trim().length > 0) {
    try {
      payload = JSON.parse(rawText)
    } catch {
      const parseErrorMessage =
        response.status === 401
          ? '未登录或登录已过期'
          : response.status === 403
            ? '无权限执行该操作'
            : '服务器返回了无法解析的响应'

      if (response.status === 401 && !silentAuth) {
        dispatchAuthEvent('auth:unauthorized', {
          path,
          message: parseErrorMessage,
        })
      } else if (response.status === 403 && !silentAuth) {
        dispatchAuthEvent('auth:forbidden', {
          path,
          message: parseErrorMessage,
        })
      }

      throw new ApiError(
        parseErrorMessage,
        response.ok ? 500 : response.status,
        response.status,
      )
    }
  } else if (response.ok) {
    return undefined as T
  }

  if (!response.ok || !isEnvelope<T>(payload) || payload.code !== 200) {
    const code = isEnvelope<T>(payload) ? payload.code : response.status
    const message =
      isEnvelope<T>(payload) && payload.message
        ? payload.message
        : `请求失败（HTTP ${response.status}）`

    if ((response.status === 401 || code === 401) && !silentAuth) {
      dispatchAuthEvent('auth:unauthorized', { path, message })
    } else if ((response.status === 403 || code === 403) && !silentAuth) {
      dispatchAuthEvent('auth:forbidden', { path, message })
    }

    throw new ApiError(message, code, response.status)
  }

  return (payload.data === undefined ? undefined : payload.data) as T
}

export function toQuery(
  values: Record<string, string | number | boolean | undefined | null>,
): string {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function getApiFilePreviewUrl(id: number): string {
  return `/api/files/${id}/preview`
}

export function getApiFileDownloadUrl(id: number): string {
  return `/api/files/${id}/download`
}
