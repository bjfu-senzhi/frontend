import { request, toQuery } from '@/api/request'
import type {
  BatchDeleteResult,
  CommunityComment,
  CommunityPost,
  CommunityReport,
  ContentReview,
  LikeResult,
  PageResult,
  PostCategory,
  PostPayload,
  PostStatus,
  SiteNotification,
} from '@/types/communityNotify'

interface PageParams {
  page?: number
  pageSize?: number
}

interface PostQuery extends PageParams {
  keyword?: string
  category?: PostCategory
  status?: PostStatus
}

interface ReportQuery extends PageParams {
  status?: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  targetType?: 'POST' | 'COMMENT'
  keyword?: string
}

interface ReviewQuery extends PageParams {
  action?: string
  targetType?: 'POST' | 'COMMENT' | 'REPORT'
  keyword?: string
}

interface NotificationQuery extends PageParams {
  type?: string
  read?: boolean
  keyword?: string
}

export function listPosts(params: PostQuery) {
  return request<PageResult<CommunityPost>>(
    `/community/posts${toQuery({ ...params })}`,
  )
}

export function getPost(id: number) {
  return request<CommunityPost>(`/community/posts/${id}`)
}

export function listComments(postId: number) {
  return request<CommunityComment[]>(`/community/posts/${postId}/comments`)
}

export function createPost(payload: PostPayload) {
  return request<CommunityPost>('/community/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updatePost(id: number, payload: PostPayload) {
  return request<CommunityPost>(`/community/posts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function submitPost(id: number) {
  return request<void>(`/community/posts/${id}/submit`, { method: 'POST' })
}

export function listMyPosts(params: PostQuery) {
  return request<PageResult<CommunityPost>>(
    `/community/my/posts${toQuery({ ...params })}`,
  )
}

export function deletePost(id: number) {
  return request<void>(`/community/posts/${id}`, { method: 'DELETE' })
}

export function batchDeletePosts(ids: number[]) {
  return request<BatchDeleteResult>('/community/posts/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  })
}

export function toggleLike(postId: number) {
  return request<LikeResult>(`/community/posts/${postId}/like`, {
    method: 'POST',
  })
}

export function createComment(postId: number, content: string) {
  return request<CommunityComment>(`/community/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export function deleteComment(commentId: number) {
  return request<void>(`/community/comments/${commentId}`, {
    method: 'DELETE',
  })
}

export function createReport(
  targetType: 'POST' | 'COMMENT',
  targetId: number,
  reason: string,
) {
  return request<number>('/community/reports', {
    method: 'POST',
    body: JSON.stringify({ targetType, targetId, reason }),
  })
}

export function listAdminPosts(params: PostQuery) {
  return request<PageResult<CommunityPost>>(
    `/community/admin/posts${toQuery({ ...params })}`,
  )
}

export function reviewPost(
  id: number,
  action: 'APPROVE' | 'RETURN' | 'TAKE_DOWN',
  reason?: string,
) {
  return request<CommunityPost>(`/community/admin/posts/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ action, reason }),
  })
}

export function listReports(params: ReportQuery) {
  return request<PageResult<CommunityReport>>(
    `/community/admin/reports${toQuery({ ...params })}`,
  )
}

export function handleReport(
  id: number,
  action: 'REPORT_ACCEPT' | 'REPORT_REJECT',
  note: string,
) {
  return request<void>(`/community/admin/reports/${id}/handle`, {
    method: 'POST',
    body: JSON.stringify({ action, note }),
  })
}

export function listReviews(params: ReviewQuery) {
  return request<PageResult<ContentReview>>(
    `/community/admin/reviews${toQuery({ ...params })}`,
  )
}

export function listNotifications(params: NotificationQuery) {
  return request<PageResult<SiteNotification>>(
    `/notifications${toQuery({ ...params })}`,
  )
}

export function getUnreadCount() {
  return request<{ count: number }>('/notifications/unread-count')
}

export function markNotificationRead(id: number) {
  return request<void>(`/notifications/${id}/read`, { method: 'PUT' })
}

export function markNotificationsRead(ids: number[]) {
  return request<number>('/notifications/read-batch', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
  })
}

export function deleteNotifications(ids: number[]) {
  return request<BatchDeleteResult>('/notifications/batch', {
    method: 'DELETE',
    body: JSON.stringify({ ids }),
  })
}
