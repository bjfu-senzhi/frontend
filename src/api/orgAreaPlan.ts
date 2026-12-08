import { request, toQuery } from "@/api/request"
import type {
  BatchDeleteRequest,
  BatchDeleteResult,
  FieldProject,
  FieldProjectSaveRequest,
  Organization,
  OrganizationQuery,
  OrganizationSaveRequest,
  OrgMember,
  OrgMemberSaveRequest,
  PageResult,
  ProjectQuery,
  TaskCancelRequest,
  TaskPlan,
  TaskQuery,
  TaskReassignRequest,
  TaskSaveRequest,
  WorkArea,
  WorkAreaQuery,
  WorkAreaSaveRequest,
} from "@/types/orgAreaPlan"

interface MemberQuery {
  page?: number
  pageSize?: number
  keyword?: string
  duty?: OrgMember["duty"]
  status?: OrgMember["status"]
}

/**
 * 查询单位分页列表。
 * 最终请求示例：GET /api/field/orgs?page=1&pageSize=10
 */
export function listOrganizations(params: OrganizationQuery = {}) {
  return request<PageResult<Organization>>(
    `/field/orgs${toQuery({ ...params })}`,
  )
}

export function createOrganization(payload: OrganizationSaveRequest) {
  return request<number>("/field/orgs", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function getOrganization(id: number) {
  return request<Organization>(`/field/orgs/${id}`)
}

export function updateOrganization(
  id: number,
  payload: OrganizationSaveRequest,
) {
  return request<void>(`/field/orgs/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export function deleteOrganization(id: number) {
  return request<void>(`/field/orgs/${id}`, { method: "DELETE" })
}

export function batchDeleteOrganizations(payload: BatchDeleteRequest) {
  return request<BatchDeleteResult>("/field/orgs/batch-delete", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function listOrgMembers(
  orgId: number,
  params: MemberQuery = {},
) {
  return request<PageResult<OrgMember>>(
    `/field/orgs/${orgId}/members${toQuery({ ...params })}`,
  )
}

export function addOrgMember(
  orgId: number,
  payload: OrgMemberSaveRequest,
) {
  return request<number>(`/field/orgs/${orgId}/members`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function updateOrgMember(
  orgId: number,
  memberId: number,
  payload: OrgMemberSaveRequest,
) {
  return request<void>(`/field/orgs/${orgId}/members/${memberId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export function listProjects(params: ProjectQuery = {}) {
  return request<PageResult<FieldProject>>(
    `/field/projects${toQuery({ ...params })}`,
  )
}

export function createProject(payload: FieldProjectSaveRequest) {
  return request<number>("/field/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function getProject(id: number) {
  return request<FieldProject>(`/field/projects/${id}`)
}

export function updateProject(
  id: number,
  payload: FieldProjectSaveRequest,
) {
  return request<void>(`/field/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export function deleteProject(id: number) {
  return request<void>(`/field/projects/${id}`, { method: "DELETE" })
}

export function batchDeleteProjects(payload: BatchDeleteRequest) {
  return request<BatchDeleteResult>("/field/projects/batch-delete", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function listWorkAreas(params: WorkAreaQuery = {}) {
  return request<PageResult<WorkArea>>(
    `/field/areas${toQuery({ ...params })}`,
  )
}

export function createWorkArea(payload: WorkAreaSaveRequest) {
  return request<number>("/field/areas", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function getWorkArea(id: number) {
  return request<WorkArea>(`/field/areas/${id}`)
}

export function updateWorkArea(id: number, payload: WorkAreaSaveRequest) {
  return request<void>(`/field/areas/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export function deleteWorkArea(id: number) {
  return request<void>(`/field/areas/${id}`, { method: "DELETE" })
}

export function batchDeleteWorkAreas(payload: BatchDeleteRequest) {
  return request<BatchDeleteResult>("/field/areas/batch-delete", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function listTasks(params: TaskQuery = {}) {
  return request<PageResult<TaskPlan>>(
    `/field/tasks${toQuery({ ...params })}`,
  )
}

export function createTask(payload: TaskSaveRequest) {
  return request<number>("/field/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function getTask(id: number) {
  return request<TaskPlan>(`/field/tasks/${id}`)
}

export function updateTask(id: number, payload: TaskSaveRequest) {
  return request<void>(`/field/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

/**
 * 发布任务。
 * 最终请求：POST /api/field/tasks/{id}/publish
 */
export function publishTask(id: number) {
  return request<TaskPlan>(`/field/tasks/${id}/publish`, { method: "POST" })
}

export function reassignTask(id: number, payload: TaskReassignRequest) {
  return request<TaskPlan>(`/field/tasks/${id}/reassign`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function cancelTask(id: number, payload: TaskCancelRequest) {
  return request<TaskPlan>(`/field/tasks/${id}/cancel`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function deleteTask(id: number) {
  return request<void>(`/field/tasks/${id}`, { method: "DELETE" })
}

export function batchDeleteTasks(payload: BatchDeleteRequest) {
  return request<BatchDeleteResult>("/field/tasks/batch-delete", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
