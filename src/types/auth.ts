import type { DataScope, RoleCode } from '@/types/common'

export interface CurrentUserVO {
  id: number
  username: string
  realName: string
  email?: string | null
  phone?: string | null
  avatarFileId?: number | null
  status: 0 | 1
  lastLoginAt?: string | null
  roles: string[]
  superAdmin: boolean
}

export interface RoleVO {
  id: number
  roleCode: RoleCode | string
  roleName: string
  superAdmin: boolean
  dataScope: DataScope
  description?: string | null
}

export interface AdminUserVO {
  id: number
  username: string
  realName: string
  email?: string | null
  phone?: string | null
  avatarFileId?: number | null
  status: 0 | 1
  lastLoginAt?: string | null
  createdAt?: string | null
  roles: RoleVO[]
}

export interface RegisterPayload {
  username: string
  password: string
  realName: string
  email?: string
  phone?: string
  securityQuestion?: string
  securityAnswer?: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface UpdateProfilePayload {
  realName: string
  email?: string | null
  phone?: string | null
  avatarFileId?: number | null
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

export interface SecurityQuestionVO {
  username: string
  securityQuestion: string
}

export interface ResetPasswordPayload {
  username: string
  securityAnswer: string
  newPassword: string
}

export interface AdminUserQuery {
  page?: number
  pageSize?: number
  username?: string
  realName?: string
  roleCode?: string
  status?: 0 | 1
}

export interface BindFileRelationPayload {
  bizType: string
  bizId: number
  sortOrder?: number
}
