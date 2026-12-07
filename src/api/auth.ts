import { request, toQuery } from '@/api/request'
import type {
  AdminUserQuery,
  AdminUserVO,
  ChangePasswordPayload,
  CurrentUserVO,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  RoleVO,
  SecurityQuestionVO,
  UpdateProfilePayload,
} from '@/types/auth'
import type { BatchDeleteResult, PageResult } from '@/types/common'

export function register(payload: RegisterPayload) {
  return request<number>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function login(payload: LoginPayload) {
  return request<CurrentUserVO>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function logout() {
  return request<void>('/auth/logout', {
    method: 'POST',
  })
}

export function getCurrentUser() {
  return request<CurrentUserVO>('/auth/me', {
    silentAuth: true,
  })
}

export function updateProfile(payload: UpdateProfilePayload) {
  return request<CurrentUserVO>('/auth/me', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function changePassword(payload: ChangePasswordPayload) {
  return request<void>('/auth/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function getSecurityQuestion(username: string) {
  return request<SecurityQuestionVO>(
    `/auth/security-question${toQuery({ username })}`,
  )
}

export function resetPassword(payload: ResetPasswordPayload) {
  return request<void>('/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listAdminUsers(params: AdminUserQuery = {}) {
  return request<PageResult<AdminUserVO>>(
    `/admin/users${toQuery({ ...params })}`,
  )
}

export function getAdminUser(id: number) {
  return request<AdminUserVO>(`/admin/users/${id}`)
}

export function updateAdminUserStatus(id: number, status: 0 | 1) {
  return request<AdminUserVO>(`/admin/users/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
}

export function updateAdminUserRoles(id: number, roleIds: number[]) {
  return request<AdminUserVO>(`/admin/users/${id}/roles`, {
    method: 'PUT',
    body: JSON.stringify({ roleIds }),
  })
}

export function batchDeleteAdminUsers(ids: number[], reason?: string) {
  return request<BatchDeleteResult>('/admin/users/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ ids, reason }),
  })
}

export function listAdminRoles() {
  return request<RoleVO[]>('/admin/roles')
}
