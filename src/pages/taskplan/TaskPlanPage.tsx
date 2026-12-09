import { useCallback, useEffect, useState, type ReactNode } from "react"
import { useSearchParams } from "react-router-dom"
import {
  Ban,
  CalendarClock,
  Eye,
  MapPinPlus,
  Pencil,
  Search,
  Send,
  Trash2,
  UserRoundX,
  UsersRound,
} from "lucide-react"
import { toast } from "sonner"
import {
  batchDeleteTasks,
  cancelTask,
  createTask,
  deleteTask,
  getTask,
  listProjects,
  listTasks,
  listWorkAreas,
  publishTask,
  reassignTask,
  updateTask,
} from "@/api/orgAreaPlan"
import { Badge } from "@/components/ui/badge"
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
  ExecutionType,
  FieldProject,
  PageResult,
  SiteType,
  SurveySiteSaveRequest,
  TaskPlan,
  TaskPriority,
  TaskSaveRequest,
  TaskStatus,
  WorkArea,
} from "@/types/orgAreaPlan"
import {
  ListState,
  PageIntro,
  Pager,
  StatusBadge,
} from "@/pages/org/components/M7Ui"
import { formatDate } from "@/pages/org/components/M7Utils"

export function TaskPlanPage({
  mobile = false,
  initialTaskId,
  editTask = false,
}: {
  mobile?: boolean
  initialTaskId?: number
  editTask?: boolean
}) {
  // 查询条件状态：分页、项目、区域、执行方式、状态和关键词。
  const [searchParams] = useSearchParams()
  const initialProjectId = searchParams.get("projectId")
  const initialWorkAreaId = searchParams.get("workAreaId")
  // result 是后端返回的分页数据；editing/viewing/actionTask 控制三个业务弹窗。
  const [projects, setProjects] = useState<FieldProject[]>([])
  const [filterAreas, setFilterAreas] = useState<WorkArea[]>([])
  const [result, setResult] = useState<PageResult<TaskPlan> | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [projectId, setProjectId] = useState<number | "">(
    initialProjectId ? Number(initialProjectId) : "",
  )
  const [workAreaId, setWorkAreaId] = useState<number | "">(
    initialWorkAreaId ? Number(initialWorkAreaId) : "",
  )
  const [executionType, setExecutionType] = useState<ExecutionType | "">("")
  const [status, setStatus] = useState<TaskStatus | "">("")
  const [search, setSearch] = useState("")
  const [keyword, setKeyword] = useState("")
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [editing, setEditing] = useState<TaskPlan | null | undefined>()
  const [viewing, setViewing] = useState<TaskPlan | null>(null)
  const [actionTask, setActionTask] = useState<TaskPlan | null>(null)
  const [actionMode, setActionMode] = useState<"reassign" | "cancel">("reassign")

  useEffect(() => {
    if (!initialTaskId) return
    getTask(initialTaskId)
      .then((task) => {
        if (editTask) setEditing(task)
        else setViewing(task)
      })
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "任务详情加载失败"),
      )
  }, [editTask, initialTaskId])

  useEffect(() => {
    Promise.all([
      listProjects({ pageSize: 100 }),
      listWorkAreas({ pageSize: 100 }),
    ])
      .then(([projectData, areaData]) => {
        setProjects(projectData.records)
        setFilterAreas(areaData.records)
      })
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "筛选项加载失败"),
      )
  }, [])

  /**
   * 加载任务列表。
   * 页面只负责组合查询条件，分页、单位权限和任务范围判断都由后端完成。
   */
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listTasks({
        page,
        pageSize: mobile ? 6 : 10,
        projectId: projectId || undefined,
        workAreaId: workAreaId || undefined,
        executionType: executionType || undefined,
        status: status || undefined,
        keyword: keyword || undefined,
      })
      setResult(data)
      if (!data.records.length && page > 1) {
        setPage((value) => value - 1)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "任务加载失败")
    } finally {
      setLoading(false)
    }
  }, [executionType, keyword, mobile, page, projectId, status, workAreaId])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  useEffect(() => {
    queueMicrotask(() => setSelected(new Set()))
  }, [executionType, keyword, page, projectId, status, workAreaId])

  const rows = result?.records ?? []
  const allSelected = rows.length > 0 && rows.every((item) => selected.has(item.id))
  const areaOptions = filterAreas.filter(
    (area) => !projectId || area.projectId === projectId,
  )

  const toggle = (id: number) => {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const save = async (payload: TaskSaveRequest) => {
    try {
      if (editing) {
        await updateTask(editing.id, payload)
        toast.success("任务草稿已修改")
      } else {
        await createTask(payload)
        toast.success("任务草稿已创建")
      }
      setEditing(undefined)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存任务失败")
    }
  }

  const view = async (id: number) => {
    try {
      setViewing(await getTask(id))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "任务详情加载失败")
    }
  }

  /**
   * 前端只负责发发布请求。
   * 真正的状态检查、点位校验、快照和事务都在 Java 后端。
   */
  const publish = async (task: TaskPlan) => {
    if (!window.confirm(`发布任务“${task.name}”？发布后将锁定计划快照。`)) return
    try {
      await publishTask(task.id)
      toast.success("任务已发布并通知执行人员")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "任务发布失败")
    }
  }

  const remove = async (task: TaskPlan) => {
    if (!window.confirm(`确认删除任务草稿“${task.name}”？`)) return
    try {
      await deleteTask(task.id)
      toast.success("任务草稿已删除")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除任务失败")
    }
  }

  const removeBatch = async () => {
    if (!selected.size || !window.confirm(`确认删除选中的 ${selected.size} 个任务草稿？`)) {
      return
    }
    try {
      const data = await batchDeleteTasks({ ids: [...selected] })
      if (data.failCount) {
        toast.warning(
          `成功 ${data.successCount} 个，失败 ${data.failCount} 个：${data.failures
            .map((item) => item.reason)
            .join("；")}`,
        )
      } else {
        toast.success(`已删除 ${data.successCount} 个任务草稿`)
      }
      setSelected(new Set())
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "批量删除失败")
    }
  }

  const openAction = (task: TaskPlan, mode: "reassign" | "cancel") => {
    setActionTask(task)
    setActionMode(mode)
  }

  return (
    <div className="space-y-5">
      <PageIntro
        mobile={mobile}
        eyebrow="M7 任务发布"
        title="计划点、无人机样线与任务分派"
        description="先选择项目、作业区和分区，再设计地面计划点或无人机普查计划。发布时由服务端复核空间范围、成员、时间和材料要求。"
        actionLabel="新建任务草稿"
        onAction={() => setEditing(null)}
      />

      <div className="grid gap-3 rounded-2xl bg-white p-3 ring-1 ring-emerald-950/5 xl:grid-cols-[1fr_180px_180px_140px_140px_auto]">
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
            placeholder="任务编号、名称或目标物种"
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit" variant="outline" size="icon">
            <Search />
          </Button>
        </form>
        <select
          className="h-8 rounded-lg border bg-white px-2 text-sm"
          value={projectId}
          onChange={(event) => {
            setProjectId(event.target.value ? Number(event.target.value) : "")
            setWorkAreaId("")
            setPage(1)
          }}
        >
          <option value="">全部项目</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <select
          className="h-8 rounded-lg border bg-white px-2 text-sm"
          value={workAreaId}
          onChange={(event) => {
            setWorkAreaId(event.target.value ? Number(event.target.value) : "")
            setPage(1)
          }}
        >
          <option value="">全部区域</option>
          {areaOptions.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
        </select>
        <select
          className="h-8 rounded-lg border bg-white px-2 text-sm"
          value={executionType}
          onChange={(event) => {
            setExecutionType(event.target.value as ExecutionType | "")
            setPage(1)
          }}
        >
          <option value="">全部方式</option>
          <option value="GROUND">地面走查</option>
          <option value="UAV">无人机巡查</option>
        </select>
        <select
          className="h-8 rounded-lg border bg-white px-2 text-sm"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as TaskStatus | "")
            setPage(1)
          }}
        >
          <option value="">全部状态</option>
          <option value="DRAFT">草稿</option>
          <option value="PENDING_ACCEPT">待接收</option>
          <option value="PENDING_START">待开始</option>
          <option value="IN_PROGRESS">进行中</option>
          <option value="PENDING_ACCEPTANCE">待验收</option>
          <option value="COMPLETED">已完成</option>
          <option value="NEED_FIX">需补正</option>
          <option value="CANCELLED">已取消</option>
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
        emptyTitle="没有匹配的任务"
        emptyDescription="先建立作业区，再创建地面计划点或无人机巡查计划。"
      >
        {mobile ? (
          <div className="space-y-3">
            {rows.map((task) => (
              <Card key={task.id} className="bg-white">
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 size-4"
                      checked={selected.has(task.id)}
                      onChange={() => toggle(task.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{task.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {task.taskNo} · {task.workAreaName}
                            {task.zoneName ? ` / ${task.zoneName}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={task.status} label={task.statusName} />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {task.executionTypeName} · {task.priorityName}优先级 ·{" "}
                        {task.requiredSiteCount}/{task.siteCount} 必到点
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button size="sm" variant="outline" onClick={() => void view(task.id)}>
                      <Eye data-icon="inline-start" />
                      详情
                    </Button>
                    {task.status === "DRAFT" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => setEditing(task)}>
                          编辑
                        </Button>
                        <Button size="sm" onClick={() => void publish(task)}>
                          发布
                        </Button>
                      </>
                    )}
                    {(task.status === "PENDING_ACCEPT" ||
                      task.status === "PENDING_START") && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openAction(task, "reassign")}
                        >
                          <UsersRound data-icon="inline-start" />
                          重新分派
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openAction(task, "cancel")}
                        >
                          取消
                        </Button>
                      </>
                    )}
                    {task.status === "DRAFT" && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => void remove(task)}
                      >
                        删除
                      </Button>
                    )}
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
                    <TableHead>任务</TableHead>
                    <TableHead>区域范围</TableHead>
                    <TableHead>方式</TableHead>
                    <TableHead>执行人</TableHead>
                    <TableHead>计划时间</TableHead>
                    <TableHead>点位</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selected.has(task.id)}
                          onChange={() => toggle(task.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{task.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {task.taskNo} · {task.projectName}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p>{task.workAreaName}</p>
                        <p className="text-xs text-muted-foreground">
                          {task.zoneName || "整个作业区"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{task.executionTypeName}</Badge>
                      </TableCell>
                      <TableCell>
                        {task.executorId ? `用户 #${task.executorId}` : "未分派"}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-xs">
                          <CalendarClock className="size-3.5" />
                          {formatDate(task.startAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {task.requiredSiteCount}/{task.siteCount}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} label={task.statusName} />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => void view(task.id)}
                          >
                            <Eye />
                          </Button>
                          {task.status === "DRAFT" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setEditing(task)}
                              >
                                <Pencil />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-emerald-700"
                                onClick={() => void publish(task)}
                              >
                                <Send />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-destructive"
                                onClick={() => void remove(task)}
                              >
                                <Trash2 />
                              </Button>
                            </>
                          )}
                          {(task.status === "PENDING_ACCEPT" ||
                            task.status === "PENDING_START") && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => openAction(task, "reassign")}
                              >
                                <UserRoundX />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-amber-700"
                                onClick={() => openAction(task, "cancel")}
                              >
                                <Ban />
                              </Button>
                            </>
                          )}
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

      <TaskFormDialog
        open={editing !== undefined}
        initial={editing || null}
        projects={projects}
        onOpenChange={(open) => !open && setEditing(undefined)}
        onSubmit={save}
      />
      <TaskDetailDialog task={viewing} onClose={() => setViewing(null)} />
      <TaskActionDialog
        task={actionTask}
        mode={actionMode}
        onClose={() => setActionTask(null)}
        onDone={async () => {
          setActionTask(null)
          await load()
        }}
      />
    </div>
  )
}

function TaskFormDialog({
  open,
  initial,
  projects,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  initial: TaskPlan | null
  projects: FieldProject[]
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: TaskSaveRequest) => Promise<void>
}) {
  const [projectId, setProjectId] = useState<number | "">("")
  const [areas, setAreas] = useState<WorkArea[]>([])
  const [workAreaId, setWorkAreaId] = useState<number | "">("")
  const [zoneId, setZoneId] = useState<number | "">("")
  const [taskNo, setTaskNo] = useState("")
  const [name, setName] = useState("")
  const [executionType, setExecutionType] = useState<ExecutionType>("GROUND")
  const [targetSpecies, setTargetSpecies] = useState("")
  const [objective, setObjective] = useState("")
  const [priority, setPriority] = useState<TaskPriority>("NORMAL")
  const [leaderId, setLeaderId] = useState("")
  const [executorId, setExecutorId] = useState("")
  const [startAt, setStartAt] = useState("")
  const [endAt, setEndAt] = useState("")
  const [materialRequirement, setMaterialRequirement] = useState("")
  const [taskBoundaryJson, setTaskBoundaryJson] = useState("")
  const [surveyAreaJson, setSurveyAreaJson] = useState("")
  const [takeoffLng, setTakeoffLng] = useState("")
  const [takeoffLat, setTakeoffLat] = useState("")
  const [plannedRouteJson, setPlannedRouteJson] = useState("")
  const [imageRequirement, setImageRequirement] = useState("")
  const [sites, setSites] = useState<SurveySiteSaveRequest[]>([])
  const [pending, setPending] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const loadAreas = useCallback(async (id: number) => {
    try {
      const data = await listWorkAreas({ projectId: id, pageSize: 100 })
      setAreas(data.records)
    } catch {
      setAreas([])
    }
  }, [])

  useEffect(() => {
    if (!open) return
    queueMicrotask(async () => {
      setLoadingDetail(Boolean(initial))
      let task: TaskPlan | null = initial
      if (initial) {
        try {
          task = await getTask(initial.id)
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "任务详情加载失败")
        }
      }
      const nextProjectId = task?.projectId ?? projects[0]?.id ?? ""
      setProjectId(nextProjectId)
      setWorkAreaId(task?.workAreaId ?? "")
      setZoneId(task?.zoneId ?? "")
      setTaskNo(task?.taskNo ?? "")
      setName(task?.name ?? "")
      setExecutionType(task?.executionType ?? "GROUND")
      setTargetSpecies(task?.targetSpecies ?? "")
      setObjective(task?.objective ?? "")
      setPriority(task?.priority ?? "NORMAL")
      setLeaderId(task?.leaderId ? String(task.leaderId) : "")
      setExecutorId(task?.executorId ? String(task.executorId) : "")
      setStartAt(toInputDateTime(task?.startAt))
      setEndAt(toInputDateTime(task?.endAt))
      setMaterialRequirement(task?.materialRequirement ?? "")
      setTaskBoundaryJson(task?.taskBoundaryJson ?? "")
      setSurveyAreaJson(task?.surveyAreaJson ?? "")
      setTakeoffLng(task?.takeoffLng != null ? String(task.takeoffLng) : "")
      setTakeoffLat(task?.takeoffLat != null ? String(task.takeoffLat) : "")
      setPlannedRouteJson(task?.plannedRouteJson ?? "")
      setImageRequirement(task?.imageRequirement ?? "")
      setSites(
        task?.sites?.map((site) => ({
          seqNo: site.seqNo,
          name: site.name,
          siteType: site.siteType,
          lng: site.lng,
          lat: site.lat,
          required: site.required,
          radiusM: site.radiusM,
          minPhotoCount: site.minPhotoCount,
          habitat: site.habitat ?? undefined,
          description: site.description ?? undefined,
        })) ?? [emptySite(1)],
      )
      if (nextProjectId) await loadAreas(Number(nextProjectId))
      setLoadingDetail(false)
    })
  }, [initial, loadAreas, open, projects])

  const areasForProject = areas.filter((area) => area.projectId === projectId)
  const roots = areasForProject.filter((area) => area.parentId == null)
  const zones = areasForProject.filter(
    (area) => workAreaId && area.parentId === workAreaId,
  )

  const updateSite = (
    index: number,
    patch: Partial<SurveySiteSaveRequest>,
  ) => {
    setSites((current) =>
      current.map((site, itemIndex) =>
        itemIndex === index ? { ...site, ...patch } : site,
      ),
    )
  }

  const submit = async () => {
    if (!projectId || !workAreaId) return
    setPending(true)
    try {
      await onSubmit({
        projectId: Number(projectId),
        workAreaId: Number(workAreaId),
        zoneId: zoneId ? Number(zoneId) : null,
        taskNo: taskNo.trim(),
        name: name.trim(),
        executionType,
        targetSpecies,
        objective,
        priority,
        leaderId: leaderId ? Number(leaderId) : null,
        executorId: executorId ? Number(executorId) : null,
        startAt: toApiDateTime(startAt),
        endAt: toApiDateTime(endAt),
        materialRequirement,
        taskBoundaryJson: taskBoundaryJson.trim() || null,
        surveyAreaJson:
          executionType === "UAV" ? surveyAreaJson.trim() || null : null,
        takeoffLng:
          executionType === "UAV" && takeoffLng ? Number(takeoffLng) : null,
        takeoffLat:
          executionType === "UAV" && takeoffLat ? Number(takeoffLat) : null,
        plannedRouteJson:
          executionType === "UAV" ? plannedRouteJson.trim() || null : null,
        imageRequirement: executionType === "UAV" ? imageRequirement : undefined,
        sites:
          executionType === "GROUND"
            ? sites.map((site, index) => ({ ...site, seqNo: index + 1, siteType: "POINT" }))
            : [],
      })
      onOpenChange(false)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{initial ? "修改任务草稿" : "新建任务草稿"}</DialogTitle>
          <DialogDescription>
            区域和点位越界、时间错误、执行人非本单位成员时，保存或发布会由服务端拒绝。
          </DialogDescription>
        </DialogHeader>
        {loadingDetail ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            正在加载任务计划…
          </p>
        ) : (
          <div className="space-y-5">
            <section className="grid gap-4 rounded-2xl border bg-white p-4 md:grid-cols-3">
              <Field label="调查项目">
                <select
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  value={projectId}
                  onChange={(event) => {
                    const value = event.target.value ? Number(event.target.value) : ""
                    setProjectId(value)
                    setWorkAreaId("")
                    setZoneId("")
                    if (value) void loadAreas(Number(value))
                  }}
                >
                  <option value="">请选择项目</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="作业区">
                <select
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  value={workAreaId}
                  onChange={(event) => {
                    setWorkAreaId(event.target.value ? Number(event.target.value) : "")
                    setZoneId("")
                  }}
                >
                  <option value="">请选择作业区</option>
                  {roots.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="执行分区">
                <select
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  value={zoneId}
                  onChange={(event) =>
                    setZoneId(event.target.value ? Number(event.target.value) : "")
                  }
                >
                  <option value="">整个作业区</option>
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="任务编号">
                <Input value={taskNo} onChange={(event) => setTaskNo(event.target.value)} />
              </Field>
              <Field label="任务名称">
                <Input value={name} onChange={(event) => setName(event.target.value)} />
              </Field>
              <Field label="执行方式">
                <select
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  value={executionType}
                  onChange={(event) =>
                    setExecutionType(event.target.value as ExecutionType)
                  }
                >
                  <option value="GROUND">地面走查</option>
                  <option value="UAV">无人机巡查</option>
                </select>
              </Field>
              <Field label="目标物种">
                <Input
                  value={targetSpecies}
                  placeholder="物种名或待鉴定"
                  onChange={(event) => setTargetSpecies(event.target.value)}
                />
              </Field>
              <Field label="优先级">
                <select
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as TaskPriority)}
                >
                  <option value="LOW">低</option>
                  <option value="NORMAL">普通</option>
                  <option value="HIGH">高</option>
                  <option value="URGENT">紧急</option>
                </select>
              </Field>
              <Field label="调查目标">
                <Input value={objective} onChange={(event) => setObjective(event.target.value)} />
              </Field>
              <Field label="负责人用户 ID">
                <Input value={leaderId} onChange={(event) => setLeaderId(event.target.value)} />
              </Field>
              <Field label="执行人员用户 ID">
                <Input value={executorId} onChange={(event) => setExecutorId(event.target.value)} />
              </Field>
              <Field label="开始时间">
                <Input
                  type="datetime-local"
                  value={startAt}
                  onChange={(event) => setStartAt(event.target.value)}
                />
              </Field>
              <Field label="结束时间">
                <Input
                  type="datetime-local"
                  value={endAt}
                  onChange={(event) => setEndAt(event.target.value)}
                />
              </Field>
              <Field label="材料要求" className="md:col-span-2">
                <Input
                  value={materialRequirement}
                  onChange={(event) => setMaterialRequirement(event.target.value)}
                />
              </Field>
              <Field label="任务范围 GeoJSON（可选）" className="md:col-span-3">
                <Textarea
                  value={taskBoundaryJson}
                  className="min-h-24 font-mono text-xs"
                  placeholder="为空表示使用整个作业区/分区边界"
                  onChange={(event) => setTaskBoundaryJson(event.target.value)}
                />
              </Field>
            </section>

            {executionType === "GROUND" ? (
              <section className="space-y-3 rounded-2xl border bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">地面计划走查点</h3>
                    <p className="text-xs text-muted-foreground">
                      到达半径 30–300 米，最低照片 0–20 张。
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSites((current) => [...current, emptySite(current.length + 1)])}
                  >
                    <MapPinPlus data-icon="inline-start" />
                    添加计划点
                  </Button>
                </div>
                <div className="space-y-3">
                  {sites.map((site, index) => (
                    <div
                      key={index}
                      className="grid gap-2 rounded-xl bg-muted/40 p-3 md:grid-cols-[1fr_110px_110px_100px_100px_80px_auto] md:items-end"
                    >
                      <Field label={`计划点 ${index + 1}`}>
                        <Input
                          value={site.name}
                          onChange={(event) => updateSite(index, { name: event.target.value })}
                        />
                      </Field>
                      <Field label="经度">
                        <Input
                          value={site.lng ?? ""}
                          onChange={(event) =>
                            updateSite(index, {
                              lng: event.target.value ? Number(event.target.value) : null,
                            })
                          }
                        />
                      </Field>
                      <Field label="纬度">
                        <Input
                          value={site.lat ?? ""}
                          onChange={(event) =>
                            updateSite(index, {
                              lat: event.target.value ? Number(event.target.value) : null,
                            })
                          }
                        />
                      </Field>
                      <Field label="半径 m">
                        <Input
                          value={site.radiusM ?? 50}
                          onChange={(event) =>
                            updateSite(index, { radiusM: Number(event.target.value) })
                          }
                        />
                      </Field>
                      <Field label="照片数">
                        <Input
                          value={site.minPhotoCount ?? 0}
                          onChange={(event) =>
                            updateSite(index, { minPhotoCount: Number(event.target.value) })
                          }
                        />
                      </Field>
                      <label className="flex h-8 items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={site.required !== false}
                          onChange={(event) =>
                            updateSite(index, { required: event.target.checked })
                          }
                        />
                        必到
                      </label>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive"
                        disabled={sites.length <= 1}
                        onClick={() =>
                          setSites((current) => current.filter((_, itemIndex) => itemIndex !== index))
                        }
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <section className="grid gap-4 rounded-2xl border bg-white p-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <h3 className="font-semibold">无人机巡查计划</h3>
                  <p className="text-xs text-muted-foreground">
                    发布前必须填写普查区域、起降点和计划样线，且不得越出所选区域。
                  </p>
                </div>
                <Field label="普查区域 GeoJSON" className="md:col-span-2">
                  <Textarea
                    value={surveyAreaJson}
                    className="min-h-28 font-mono text-xs"
                    placeholder='{"type":"Polygon","coordinates":[...]}'
                    onChange={(event) => setSurveyAreaJson(event.target.value)}
                  />
                </Field>
                <Field label="起降点经度">
                  <Input value={takeoffLng} onChange={(event) => setTakeoffLng(event.target.value)} />
                </Field>
                <Field label="起降点纬度">
                  <Input value={takeoffLat} onChange={(event) => setTakeoffLat(event.target.value)} />
                </Field>
                <Field label="计划样线 GeoJSON" className="md:col-span-2">
                  <Textarea
                    value={plannedRouteJson}
                    className="min-h-28 font-mono text-xs"
                    placeholder='{"type":"LineString","coordinates":[...]}'
                    onChange={(event) => setPlannedRouteJson(event.target.value)}
                  />
                </Field>
                <Field label="影像要求" className="md:col-span-2">
                  <Input
                    value={imageRequirement}
                    onChange={(event) => setImageRequirement(event.target.value)}
                  />
                </Field>
              </section>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={
              pending ||
              loadingDetail ||
              !projectId ||
              !workAreaId ||
              !taskNo.trim() ||
              !name.trim()
            }
            onClick={() => void submit()}
          >
            {pending ? "正在校验并保存…" : "保存任务草稿"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function TaskDetailDialog({
  task,
  onClose,
}: {
  task: TaskPlan | null
  onClose: () => void
}) {
  return (
    <Dialog open={task !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{task?.name}</DialogTitle>
          <DialogDescription>
            {task?.taskNo} · {task?.executionTypeName} ·{" "}
            {task ? task.statusName : ""}
          </DialogDescription>
        </DialogHeader>
        {task && (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm md:grid-cols-3">
              <Info label="项目" value={task.projectName} />
              <Info
                label="执行范围"
                value={`${task.workAreaName}${task.zoneName ? ` / ${task.zoneName}` : ""}`}
              />
              <Info label="执行人员" value={task.executorId ? `用户 #${task.executorId}` : "未分派"} />
              <Info label="优先级" value={task.priorityName} />
              <Info label="开始" value={formatDate(task.startAt)} />
              <Info label="结束" value={formatDate(task.endAt)} />
              <Info label="快照版本" value={task.snapshotVersion || "尚未发布"} />
              <Info label="目标物种" value={task.targetSpecies || "待鉴定"} />
              <Info label="取消原因" value={task.cancelReason || "—"} />
            </div>
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="text-xs text-muted-foreground">调查目标</p>
              <p className="mt-1 text-sm">{task.objective || "—"}</p>
              <p className="mt-3 text-xs text-muted-foreground">材料要求</p>
              <p className="mt-1 text-sm">{task.materialRequirement || "—"}</p>
              {task.imageRequirement && (
                <>
                  <p className="mt-3 text-xs text-muted-foreground">影像要求</p>
                  <p className="mt-1 text-sm">{task.imageRequirement}</p>
                </>
              )}
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="font-medium">计划点</p>
                <Badge variant="outline">
                  {task.requiredSiteCount}/{task.siteCount} 必到
                </Badge>
              </div>
              {task.sites?.length ? (
                <div className="space-y-2">
                  {task.sites.map((site) => (
                    <div
                      key={site.id}
                      className="grid gap-2 rounded-xl border bg-white p-3 text-sm md:grid-cols-[60px_1fr_160px_100px_100px_80px]"
                    >
                      <span className="text-muted-foreground">#{site.seqNo}</span>
                      <span className="font-medium">{site.name}</span>
                      <span>
                        {site.lng?.toFixed(6)}, {site.lat?.toFixed(6)}
                      </span>
                      <span>{site.radiusM} m</span>
                      <span>{site.minPhotoCount} 张照片</span>
                      <Badge variant="outline">
                        {site.required ? "必到" : "选做"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                  该任务暂无计划点
                </p>
              )}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button onClick={onClose}>关闭</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function TaskActionDialog({
  task,
  mode,
  onClose,
  onDone,
}: {
  task: TaskPlan | null
  mode: "reassign" | "cancel"
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const [executorId, setExecutorId] = useState("")
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!task) return
    queueMicrotask(() => {
      setExecutorId("")
      setReason("")
    })
  }, [mode, task])

  const submit = async () => {
    if (!task || !reason.trim()) return
    setPending(true)
    try {
      if (mode === "reassign") {
        if (!executorId) return
        await reassignTask(task.id, {
          executorId: Number(executorId),
          reason: reason.trim(),
        })
        toast.success("任务已重新分派并通知相关人员")
      } else {
        await cancelTask(task.id, { reason: reason.trim() })
        toast.success("任务已取消")
      }
      await onDone()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "任务操作失败")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={task !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "reassign" ? "重新分派任务" : "取消任务"}
          </DialogTitle>
          <DialogDescription>
            {task?.name}
            {mode === "reassign"
              ? "：新执行人员必须是本单位有效成员。"
              : "：只有草稿、待接收和待开始任务可以取消。"}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {mode === "reassign" && (
            <Field label="新执行人员用户 ID">
              <Input
                value={executorId}
                inputMode="numeric"
                onChange={(event) => setExecutorId(event.target.value)}
              />
            </Field>
          )}
          <Field label="原因">
            <Textarea
              value={reason}
              maxLength={500}
              className="min-h-24"
              placeholder="说明拒收、调整或取消原因"
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            返回
          </Button>
          <Button
            variant={mode === "cancel" ? "destructive" : "default"}
            disabled={pending || !reason.trim() || (mode === "reassign" && !executorId)}
            onClick={() => void submit()}
          >
            {pending ? "正在提交…" : mode === "reassign" ? "确认分派" : "确认取消"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`grid gap-2 ${className ?? ""}`}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  )
}

function emptySite(seqNo: number): SurveySiteSaveRequest {
  return {
    seqNo,
    name: `计划点 ${seqNo}`,
    siteType: "POINT" as SiteType,
    lng: 116.35,
    lat: 40,
    required: true,
    radiusM: 50,
    minPhotoCount: 1,
  }
}

function toInputDateTime(value?: string | null) {
  if (!value) return ""
  return value.replace(" ", "T").slice(0, 16)
}

function toApiDateTime(value: string): string | null {
  if (!value) return null
  return value.length === 16 ? `${value.replace("T", " ")}:00` : value.replace("T", " ")
}
