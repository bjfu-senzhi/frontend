import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, ExternalLink, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  deleteNotifications,
  listNotifications,
  markNotificationRead,
  markNotificationsRead,
} from '@/api/communityNotify'
import { ApiError } from '@/api/request'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import type {
  PageResult,
  SiteNotification,
} from '@/types/communityNotify'
import { EmptyState } from '@/pages/community/components/EmptyState'
import { formatTime } from '@/pages/community/components/format'

function messageOf(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return '请先登录后查看站内通知'
  }
  return error instanceof Error ? error.message : '通知操作失败'
}

export function NotificationsPage({ mobile = false }: { mobile?: boolean }) {
  const navigate = useNavigate()
  const [result, setResult] = useState<PageResult<SiteNotification> | null>(null)
  const [read, setRead] = useState<boolean | undefined>(false)
  const [selected, setSelected] = useState<number[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setResult(
        await listNotifications({
          page: 1,
          pageSize: mobile ? 20 : 50,
          read,
        }),
      )
      setSelected([])
    } catch (error) {
      toast.error(messageOf(error))
    } finally {
      setLoading(false)
    }
  }, [mobile, read])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const openNotification = async (item: SiteNotification) => {
    try {
      if (item.isRead === 0) {
        await markNotificationRead(item.id)
        window.dispatchEvent(new Event('notifications:changed'))
      }
      if (item.linkUrl) {
        navigate(item.linkUrl.replace(/^#/, ''))
      } else {
        await load()
      }
    } catch (error) {
      toast.error(messageOf(error))
    }
  }

  const batchRead = async () => {
    if (selected.length === 0) return
    try {
      const count = await markNotificationsRead(selected)
      window.dispatchEvent(new Event('notifications:changed'))
      toast.success(`已将 ${count} 条通知标记为已读`)
      await load()
    } catch (error) {
      toast.error(messageOf(error))
    }
  }

  const batchDelete = async () => {
    if (selected.length === 0) return
    if (!window.confirm(`确定删除已选中的 ${selected.length} 条通知吗？`)) {
      return
    }
    try {
      const data = await deleteNotifications(selected)
      window.dispatchEvent(new Event('notifications:changed'))
      if (data.failCount > 0) {
        toast.warning(`成功 ${data.successCount} 条，失败 ${data.failCount} 条`)
      } else {
        toast.success(`已删除 ${data.successCount} 条通知`)
      }
      await load()
    } catch (error) {
      toast.error(messageOf(error))
    }
  }

  const records = result?.records ?? []
  const allSelected =
    records.length > 0 && records.every((item) => selected.includes(item.id))

  return (
    <div className={mobile ? 'space-y-5' : 'mx-auto max-w-5xl space-y-6'}>
      <div>
        <p className="text-sm font-medium text-emerald-700">全站消息</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">通知中心</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          查看内容审核、举报处理、专家任务及野外任务等业务通知。
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { value: false, label: '未读' },
          { value: true, label: '已读' },
          { value: undefined, label: '全部' },
        ].map((item) => (
          <Button
            key={item.label}
            size="sm"
            variant={read === item.value ? 'default' : 'outline'}
            onClick={() => setRead(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <Card className="border-0 bg-white shadow-sm ring-1 ring-emerald-950/5">
        <CardContent>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(checked) =>
                  setSelected(checked ? records.map((item) => item.id) : [])
                }
              />
              全选本页
              {selected.length > 0 && (
                <span className="text-muted-foreground">
                  已选 {selected.length} 条
                </span>
              )}
            </label>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={selected.length === 0}
                onClick={() => void batchRead()}
              >
                <CheckCheck data-icon="inline-start" />
                标记已读
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={selected.length === 0}
                onClick={() => void batchDelete()}
              >
                <Trash2 data-icon="inline-start" />
                批量删除
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-24 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <EmptyState
              title="没有符合条件的通知"
              description="审核结果、专家答复和任务分派消息会集中显示在这里。"
            />
          ) : (
            <div className="space-y-3">
              {records.map((item) => (
                <article
                  key={item.id}
                  className={
                    item.isRead === 0
                      ? 'rounded-xl border border-emerald-200 bg-emerald-50/60 p-4'
                      : 'rounded-xl border bg-[#fbfcf8] p-4'
                  }
                >
                  <div className="flex gap-3">
                    <Checkbox
                      className="mt-1"
                      checked={selected.includes(item.id)}
                      onCheckedChange={(checked) =>
                        setSelected((ids) =>
                          checked
                            ? [...new Set([...ids, item.id])]
                            : ids.filter((id) => id !== item.id),
                        )
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="grid size-8 place-items-center rounded-full bg-white text-emerald-700 shadow-sm">
                            <Bell className="size-4" />
                          </span>
                          <h2 className="font-medium">{item.title}</h2>
                          {item.isRead === 0 && (
                            <Badge className="bg-amber-400 text-amber-950">
                              未读
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">
                        {item.content}
                      </p>
                      <Button
                        size="xs"
                        variant="link"
                        className="mt-2 px-0"
                        onClick={() => void openNotification(item)}
                      >
                        查看详情
                        <ExternalLink data-icon="inline-end" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
