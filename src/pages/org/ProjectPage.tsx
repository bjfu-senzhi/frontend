import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CalendarRange, MapPinned, Pencil, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  batchDeleteProjects,
  createProject,
  deleteProject,
  listOrganizations,
  listProjects,
  updateProject,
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
  FieldProject,
  FieldProjectSaveRequest,
  Organization,
  PageResult,
  ProjectStatus,
} from "@/types/orgAreaPlan"
import {
  ListState,
  PageIntro,
  Pager,
  StatusBadge,
} from "./components/M7Ui"

export function ProjectPage({ mobile = false }: { mobile?: boolean }) {
  const navigate = useNavigate()
  const [result, setResult] = useState<PageResult<FieldProject> | null>(null)
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [keyword, setKeyword] = useState("")
  const [orgId, setOrgId] = useState<number | "">("")
  const [status, setStatus] = useState<ProjectStatus | "">("")
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [editing, setEditing] = useState<FieldProject | null | undefined>()

  useEffect(() => {
    listOrganizations({ pageSize: 100 })
      .then((data) => setOrganizations(data.records))
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "单位选项加载失败"),
      )
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listProjects({
        page,
        pageSize: mobile ? 6 : 10,
        keyword: keyword || undefined,
        orgId: orgId || undefined,
        status: status || undefined,
      })
      setResult(data)
      if (data.records.length === 0 && page > 1) {
        setPage((value) => value - 1)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "项目加载失败")
    } finally {
      setLoading(false)
    }
  }, [keyword, mobile, orgId, page, status])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  useEffect(() => {
    queueMicrotask(() => setSelected(new Set()))
  }, [keyword, orgId, page, status])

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

  const save = async (payload: FieldProjectSaveRequest) => {
    try {
      if (editing) {
        await updateProject(editing.id, payload)
        toast.success("调查项目已修改")
      } else {
        await createProject(payload)
        toast.success("调查项目已创建")
      }
      setEditing(undefined)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存项目失败")
    }
  }

  const remove = async (project: FieldProject) => {
    if (
      !window.confirm(
        `确认删除项目“${project.name}”？有历史作业区或任务时会被拒绝。`,
      )
    ) {
      return
    }
    try {
      await deleteProject(project.id)
      toast.success("项目已删除")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除项目失败")
    }
  }

  const removeBatch = async () => {
    if (!selected.size || !window.confirm(`确认删除选中的 ${selected.size} 个项目？`)) {
      return
    }
    try {
      const data = await batchDeleteProjects({ ids: [...selected] })
      if (data.failCount) {
        toast.warning(
          `成功 ${data.successCount} 个，失败 ${data.failCount} 个：${data.failures
            .map((item) => item.reason)
            .join("；")}`,
        )
      } else {
        toast.success(`已删除 ${data.successCount} 个项目`)
      }
      setSelected(new Set())
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "批量删除失败")
    }
  }

  const path = mobile ? "/m/field" : "/field"

  return (
    <div className="space-y-5">
      <PageIntro
        mobile={mobile}
        eyebrow="M7 调查项目"
        title="用项目组织调查任务"
        description="项目归属于单位，负责人必须是本单位有效成员。区域和任务数量可跳转到对应列表继续维护。"
        actionLabel="新建项目"
        onAction={() => setEditing(null)}
      />

      <div className="grid gap-3 rounded-2xl bg-white p-3 ring-1 ring-emerald-950/5 lg:grid-cols-[1fr_180px_150px_auto]">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setKeyword(search.trim())
            setPage(1)
          }}
        >
          <Input
            value={search}
            placeholder="搜索项目名称"
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit" variant="outline" size="icon">
            <Search />
          </Button>
        </form>
        <select
          className="h-8 rounded-lg border bg-white px-2 text-sm"
          value={orgId}
          onChange={(event) => {
            setOrgId(event.target.value ? Number(event.target.value) : "")
            setPage(1)
          }}
        >
          <option value="">全部单位</option>
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </select>
        <select
          className="h-8 rounded-lg border bg-white px-2 text-sm"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ProjectStatus | "")
            setPage(1)
          }}
        >
          <option value="">全部状态</option>
          <option value="ACTIVE">进行中</option>
          <option value="ARCHIVED">已归档</option>
        </select>
        <Button
          variant="destructive"
          disabled={!selected.size}
          onClick={() => void removeBatch()}
        >
          <Trash2 data-icon="inline-start" />
          批量删除 {selected.size ? `(${selected.size})` : ""}
        </Button>
      </div>

      <ListState
        loading={loading}
        empty={!rows.length}
        emptyTitle="没有匹配的调查项目"
        emptyDescription="新建项目后，可以继续创建作业区、分区和调查任务。"
      >
        {mobile ? (
          <div className="space-y-3">
            {rows.map((project) => (
              <Card key={project.id} className="bg-white">
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 size-4"
                      checked={selected.has(project.id)}
                      onChange={() => toggle(project.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{project.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {project.orgName}
                          </p>
                        </div>
                        <StatusBadge
                          status={project.status}
                          label={project.statusName}
                        />
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {project.description || "暂无项目说明"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{project.areaCount} 个区域</span>
                    <span>{project.taskCount} 项任务</span>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`${path}/areas?projectId=${project.id}`)}
                    >
                      <MapPinned data-icon="inline-start" />
                      作业区
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`${path}/tasks?projectId=${project.id}`)}
                    >
                      任务
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(project)}>
                      编辑
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => void remove(project)}
                    >
                      删除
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
                    <TableHead>项目</TableHead>
                    <TableHead>所属单位</TableHead>
                    <TableHead>周期</TableHead>
                    <TableHead>关联数据</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((project) => (
                    <TableRow key={project.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selected.has(project.id)}
                          onChange={() => toggle(project.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{project.name}</p>
                        <p className="max-w-xs truncate text-xs text-muted-foreground">
                          {project.description || "暂无说明"}
                        </p>
                      </TableCell>
                      <TableCell>{project.orgName}</TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-xs">
                          <CalendarRange className="size-3.5" />
                          {project.startAt || "—"} 至 {project.endAt || "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <button
                          className="text-emerald-700 hover:underline"
                          onClick={() =>
                            navigate(`${path}/areas?projectId=${project.id}`)
                          }
                        >
                          {project.areaCount} 区域
                        </button>
                        <span className="mx-2 text-muted-foreground">/</span>
                        <button
                          className="text-emerald-700 hover:underline"
                          onClick={() =>
                            navigate(`${path}/tasks?projectId=${project.id}`)
                          }
                        >
                          {project.taskCount} 任务
                        </button>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={project.status}
                          label={project.statusName}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setEditing(project)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive"
                            onClick={() => void remove(project)}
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
      <ProjectFormDialog
        open={editing !== undefined}
        initial={editing || null}
        organizations={organizations}
        onOpenChange={(open) => !open && setEditing(undefined)}
        onSubmit={save}
      />
    </div>
  )
}

function ProjectFormDialog({
  open,
  initial,
  organizations,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  initial: FieldProject | null
  organizations: Organization[]
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: FieldProjectSaveRequest) => Promise<void>
}) {
  const [orgId, setOrgId] = useState<number | "">("")
  const [name, setName] = useState("")
  const [leaderId, setLeaderId] = useState("")
  const [startAt, setStartAt] = useState("")
  const [endAt, setEndAt] = useState("")
  const [description, setDescription] = useState("")
  const [status, setStatus] = useState<ProjectStatus>("ACTIVE")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      setOrgId(initial?.orgId ?? organizations[0]?.id ?? "")
      setName(initial?.name ?? "")
      setLeaderId(initial?.leaderId ? String(initial.leaderId) : "")
      setStartAt(initial?.startAt ?? "")
      setEndAt(initial?.endAt ?? "")
      setDescription(initial?.description ?? "")
      setStatus(initial?.status ?? "ACTIVE")
    })
  }, [initial, open, organizations])

  const submit = async () => {
    if (!orgId) return
    setPending(true)
    try {
      await onSubmit({
        orgId: Number(orgId),
        name: name.trim(),
        leaderId: leaderId ? Number(leaderId) : null,
        startAt: startAt || null,
        endAt: endAt || null,
        description,
        status,
      })
      onOpenChange(false)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{initial ? "修改调查项目" : "新建调查项目"}</DialogTitle>
          <DialogDescription>
            项目负责人必须属于所属单位；日期表示整体调查周期。
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2">
            <Label>所属单位</Label>
            <select
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              value={orgId}
              onChange={(event) =>
                setOrgId(event.target.value ? Number(event.target.value) : "")
              }
            >
              <option value="">请选择单位</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label>项目名称</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>负责人用户 ID</Label>
            <Input
              value={leaderId}
              inputMode="numeric"
              onChange={(event) => setLeaderId(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>状态</Label>
            <select
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              value={status}
              onChange={(event) => setStatus(event.target.value as ProjectStatus)}
            >
              <option value="ACTIVE">进行中</option>
              <option value="ARCHIVED">已归档</option>
            </select>
          </div>
          <div className="grid gap-2">
            <Label>开始日期</Label>
            <Input
              type="date"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>结束日期</Label>
            <Input
              type="date"
              value={endAt}
              onChange={(event) => setEndAt(event.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label>项目说明</Label>
            <Textarea
              value={description}
              className="min-h-24"
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={pending || !orgId || !name.trim()}
            onClick={() => void submit()}
          >
            {pending ? "正在保存…" : "保存"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
