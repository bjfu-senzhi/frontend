import { useCallback, useEffect, useState } from "react"
import {
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRoundCog,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import {
  addOrgMember,
  batchDeleteOrganizations,
  createOrganization,
  deleteOrganization,
  listOrganizations,
  listOrgMembers,
  updateOrganization,
  updateOrgMember,
} from "@/api/orgAreaPlan"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type {
  ActiveStatus,
  MemberDuty,
  Organization,
  OrganizationSaveRequest,
  OrgMember,
  PageResult,
} from "@/types/orgAreaPlan"
import {
  ListState,
  PageIntro,
  Pager,
  StatusBadge,
} from "./components/M7Ui"
import { formatDate } from "./components/M7Utils"

export function OrganizationPage({ mobile = false }: { mobile?: boolean }) {
  // result 保存后端返回的分页数据；loading 控制加载占位；selected 保存当前勾选的单位 ID。
  const [result, setResult] = useState<PageResult<Organization> | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState("")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<ActiveStatus | "">("")
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [editing, setEditing] = useState<Organization | null | undefined>()
  const [memberOrg, setMemberOrg] = useState<Organization | null>(null)

  /**
   * 页面加载核心方法。
   * 它把页码、关键词和状态交给 API，拿到数据后更新 result。
   * 如果删除后出现空页，会把页码自动退回到上一页。
   */
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listOrganizations({
        page,
        pageSize: mobile ? 6 : 10,
        keyword: keyword || undefined,
        status: status || undefined,
      })
      setResult(data)
      if (data.records.length === 0 && page > 1) {
        setPage((value) => value - 1)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "单位加载失败")
    } finally {
      setLoading(false)
    }
  }, [keyword, mobile, page, status])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  useEffect(() => {
    queueMicrotask(() => setSelected(new Set()))
  }, [keyword, page, status])

  const rows = result?.records ?? []
  const allSelected = rows.length > 0 && rows.every((item) => selected.has(item.id))

  const toggle = (id: number) => {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const save = async (payload: OrganizationSaveRequest) => {
    try {
      if (editing) {
        await updateOrganization(editing.id, payload)
        toast.success("单位已修改")
      } else {
        await createOrganization(payload)
        toast.success("单位已创建")
      }
      setEditing(undefined)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存单位失败")
    }
  }

  const removeOne = async (item: Organization) => {
    if (!window.confirm(`确认停用单位“${item.name}”？存在关联项目时会被拒绝。`)) {
      return
    }
    try {
      await deleteOrganization(item.id)
      toast.success("单位已停用")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "停用单位失败")
    }
  }

  const removeBatch = async () => {
    if (
      selected.size === 0 ||
      !window.confirm(`确认停用选中的 ${selected.size} 个单位？`)
    ) {
      return
    }
    try {
      const data = await batchDeleteOrganizations({ ids: [...selected] })
      if (data.failCount > 0) {
        toast.warning(
          `成功 ${data.successCount} 个，失败 ${data.failCount} 个：${data.failures
            .map((item) => item.reason)
            .join("；")}`,
        )
      } else {
        toast.success(`已停用 ${data.successCount} 个单位`)
      }
      setSelected(new Set())
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "批量停用失败")
    }
  }

  return (
    <div className="space-y-5">
      <PageIntro
        mobile={mobile}
        eyebrow="M7 单位与协作"
        title="单位成员与数据范围"
        description="单位管理者维护本单位成员、职责和状态；系统管理员维护单位。所有写操作由服务端再次校验单位归属。"
        actionLabel="新建单位"
        onAction={() => setEditing(null)}
      />

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-3 ring-1 ring-emerald-950/5 lg:flex-row lg:items-center lg:justify-between">
        <form
          className="flex flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setKeyword(search.trim())
            setPage(1)
          }}
        >
          <Input
            value={search}
            placeholder="搜索单位名称或编码"
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit" variant="outline" size="icon">
            <Search />
          </Button>
        </form>
        <div className="flex items-center gap-2">
          <select
            className="h-8 rounded-lg border bg-white px-2 text-sm"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ActiveStatus | "")
              setPage(1)
            }}
          >
            <option value="">全部状态</option>
            <option value="ACTIVE">启用</option>
            <option value="INACTIVE">停用</option>
          </select>
          <Button
            variant="destructive"
            disabled={selected.size === 0}
            onClick={() => void removeBatch()}
          >
            <Trash2 data-icon="inline-start" />
            批量停用 {selected.size > 0 ? `(${selected.size})` : ""}
          </Button>
        </div>
      </div>

      <ListState
        loading={loading}
        empty={rows.length === 0}
        emptyTitle="没有匹配的单位"
        emptyDescription="尝试更换关键词或状态；系统管理员可以创建新的测试单位。"
      >
        {mobile ? (
          <div className="space-y-3">
            {rows.map((item) => (
              <Card key={item.id} className="bg-white">
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 size-4"
                      checked={selected.has(item.id)}
                      onChange={() => toggle(item.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.code} · {item.projectCount} 个项目
                          </p>
                        </div>
                        <StatusBadge
                          status={item.status}
                          label={item.statusName}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button variant="outline" size="sm" onClick={() => setMemberOrg(item)}>
                      <Users data-icon="inline-start" />
                      成员
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setEditing(item)}>
                      <Pencil data-icon="inline-start" />
                      编辑
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => void removeOne(item)}
                    >
                      停用
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-white">
            <CardContent className="px-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={() =>
                          setSelected(
                            allSelected
                              ? new Set()
                              : new Set(rows.map((item) => item.id)),
                          )
                        }
                      />
                    </TableHead>
                    <TableHead>单位</TableHead>
                    <TableHead>编码</TableHead>
                    <TableHead>项目数</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selected.has(item.id)}
                          onChange={() => toggle(item.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="max-w-xs truncate text-xs text-muted-foreground">
                            {item.intro || "暂无简介"}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{item.code}</TableCell>
                      <TableCell>{item.projectCount}</TableCell>
                      <TableCell>
                        <StatusBadge status={item.status} label={item.statusName} />
                      </TableCell>
                      <TableCell>{formatDate(item.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMemberOrg(item)}
                          >
                            <UserRoundCog data-icon="inline-start" />
                            成员
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setEditing(item)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive"
                            onClick={() => void removeOne(item)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </ListState>

      <Pager result={result} onPageChange={setPage} />

      <OrgFormDialog
        open={editing !== undefined}
        initial={editing || null}
        onOpenChange={(open) => {
          if (!open) setEditing(undefined)
        }}
        onSubmit={save}
      />
      <MemberDialog
        org={memberOrg}
        onClose={() => setMemberOrg(null)}
        onChanged={() => void load()}
      />
    </div>
  )
}

function OrgFormDialog({
  open,
  initial,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  initial: Organization | null
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: OrganizationSaveRequest) => Promise<void>
}) {
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [intro, setIntro] = useState("")
  const [status, setStatus] = useState<ActiveStatus>("ACTIVE")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      setName(initial?.name ?? "")
      setCode(initial?.code ?? "")
      setIntro(initial?.intro ?? "")
      setStatus(initial?.status ?? "ACTIVE")
    })
  }, [initial, open])

  const submit = async () => {
    setPending(true)
    try {
      await onSubmit({ name: name.trim(), code: code.trim(), intro, status })
      onOpenChange(false)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "修改单位" : "新建单位"}</DialogTitle>
          <DialogDescription>
            单位编码全局唯一；停用单位不会删除单位下的历史项目。
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>单位名称</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>单位编码</Label>
            <Input
              value={code}
              placeholder="例如 BJFU-A"
              onChange={(event) => setCode(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>单位简介</Label>
            <Textarea
              value={intro}
              className="min-h-24"
              onChange={(event) => setIntro(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>状态</Label>
            <select
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              value={status}
              onChange={(event) => setStatus(event.target.value as ActiveStatus)}
            >
              <option value="ACTIVE">启用</option>
              <option value="INACTIVE">停用</option>
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={pending || !name.trim() || !code.trim()}
            onClick={() => void submit()}
          >
            {pending ? "正在保存…" : "保存"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MemberDialog({
  org,
  onClose,
  onChanged,
}: {
  org: Organization | null
  onClose: () => void
  onChanged: () => void
}) {
  const [members, setMembers] = useState<OrgMember[]>([])
  const [loading, setLoading] = useState(false)
  const [userId, setUserId] = useState("")
  const [duty, setDuty] = useState<MemberDuty>("WORKER")
  const [pending, setPending] = useState(false)

  const load = useCallback(async () => {
    if (!org) return
    setLoading(true)
    try {
      const data = await listOrgMembers(org.id, { pageSize: 100 })
      setMembers(data.records)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "成员加载失败")
    } finally {
      setLoading(false)
    }
  }, [org])

  useEffect(() => {
    queueMicrotask(() => {
      if (org) void load()
      else {
        setMembers([])
        setUserId("")
      }
    })
  }, [load, org])

  const add = async () => {
    if (!org || !userId.trim()) return
    setPending(true)
    try {
      await addOrgMember(org.id, {
        userId: Number(userId),
        duty,
        status: "ACTIVE",
      })
      toast.success("成员已添加或恢复")
      setUserId("")
      await load()
      onChanged()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "添加成员失败")
    } finally {
      setPending(false)
    }
  }

  const update = async (
    member: OrgMember,
    nextDuty: MemberDuty,
    nextStatus: ActiveStatus,
  ) => {
    if (!org) return
    try {
      await updateOrgMember(org.id, member.id, {
        userId: member.userId,
        duty: nextDuty,
        status: nextStatus,
      })
      toast.success("成员关系已更新")
      await load()
      onChanged()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "更新成员失败")
    }
  }

  return (
    <Dialog open={org !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{org?.name} · 单位成员</DialogTitle>
          <DialogDescription>
            用户姓名由 M1 用户摘要接口补齐；当前可维护用户 ID、职责和状态。
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 rounded-xl bg-muted/50 p-3 sm:grid-cols-[1fr_150px_auto] sm:items-end">
          <div className="grid gap-2">
            <Label>用户 ID</Label>
            <Input
              value={userId}
              inputMode="numeric"
              placeholder="例如 4"
              onChange={(event) => setUserId(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>职责</Label>
            <select
              className="h-8 rounded-lg border bg-white px-2 text-sm"
              value={duty}
              onChange={(event) => setDuty(event.target.value as MemberDuty)}
            >
              <option value="MANAGER">单位管理者</option>
              <option value="WORKER">作业人员</option>
              <option value="EXPERT">专家</option>
            </select>
          </div>
          <Button
            disabled={pending || !userId.trim()}
            onClick={() => void add()}
          >
            <Plus data-icon="inline-start" />
            添加
          </Button>
        </div>

        <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-1">
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              正在加载成员…
            </p>
          ) : members.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              暂无单位成员
            </p>
          ) : (
            members.map((member) => (
              <MemberRow key={member.id} member={member} onSave={update} />
            ))
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MemberRow({
  member,
  onSave,
}: {
  member: OrgMember
  onSave: (
    member: OrgMember,
    duty: MemberDuty,
    status: ActiveStatus,
  ) => Promise<void>
}) {
  const [duty, setDuty] = useState<MemberDuty>(member.duty)
  const [status, setStatus] = useState<ActiveStatus>(member.status)
  const [pending, setPending] = useState(false)

  return (
    <div className="grid gap-2 rounded-xl border bg-white p-3 sm:grid-cols-[1fr_130px_120px_auto] sm:items-center">
      <div>
        <p className="text-sm font-medium">
          {member.realName || member.username || `用户 #${member.userId}`}
        </p>
        <p className="text-xs text-muted-foreground">
          userId: {member.userId} · 加入于 {formatDate(member.createdAt)}
        </p>
      </div>
      <select
        className="h-8 rounded-lg border px-2 text-sm"
        value={duty}
        onChange={(event) => setDuty(event.target.value as MemberDuty)}
      >
        <option value="MANAGER">管理者</option>
        <option value="WORKER">作业人员</option>
        <option value="EXPERT">专家</option>
      </select>
      <select
        className="h-8 rounded-lg border px-2 text-sm"
        value={status}
        onChange={(event) => setStatus(event.target.value as ActiveStatus)}
      >
        <option value="ACTIVE">启用</option>
        <option value="INACTIVE">停用</option>
      </select>
      <Button
        size="sm"
        variant="outline"
        disabled={
          pending || (duty === member.duty && status === member.status)
        }
        onClick={async () => {
          setPending(true)
          try {
            await onSave(member, duty, status)
          } finally {
            setPending(false)
          }
        }}
      >
        保存
      </Button>
    </div>
  )
}
