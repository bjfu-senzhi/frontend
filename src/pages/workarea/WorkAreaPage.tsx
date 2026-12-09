import { useCallback, useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Eye, Layers3, MapPinned, Pencil, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  batchDeleteWorkAreas,
  createWorkArea,
  deleteWorkArea,
  getWorkArea,
  listProjects,
  listWorkAreas,
  updateWorkArea,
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
  AreaType,
  FieldProject,
  PageResult,
  WorkArea,
  WorkAreaSaveRequest,
} from "@/types/orgAreaPlan"
import {
  ListState,
  PageIntro,
  Pager,
  StatusBadge,
} from "@/pages/org/components/M7Ui"
import { formatDate } from "@/pages/org/components/M7Utils"
import { BoundaryPreview } from "./components/BoundaryPreview"

export function WorkAreaPage({
  mobile = false,
  initialAreaId,
}: {
  mobile?: boolean
  initialAreaId?: number
}) {
  // projectId、areaType、status、keyword 是筛选条件；selected 保存当前勾选的区域。
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialProjectId = searchParams.get("projectId")
  const [projects, setProjects] = useState<FieldProject[]>([])
  const [result, setResult] = useState<PageResult<WorkArea> | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [projectId, setProjectId] = useState<number | "">(
    initialProjectId ? Number(initialProjectId) : "",
  )
  const [search, setSearch] = useState("")
  const [keyword, setKeyword] = useState("")
  const [areaType, setAreaType] = useState<AreaType | "">("")
  const [status, setStatus] = useState<ActiveStatus | "">("")
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [editing, setEditing] = useState<WorkArea | null | undefined>()
  const [presetParent, setPresetParent] = useState<WorkArea | null>(null)
  const [viewing, setViewing] = useState<WorkArea | null>(null)

  useEffect(() => {
    if (!initialAreaId) return
    getWorkArea(initialAreaId)
      .then(setViewing)
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "区域详情加载失败"),
      )
  }, [initialAreaId])

  useEffect(() => {
    listProjects({ pageSize: 100 })
      .then((data) => setProjects(data.records))
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "项目选项加载失败"),
      )
  }, [])

  /**
   * 加载作业区列表。
   * 如果当前页删空，会自动退回上一页，避免停在空白页。
   */
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listWorkAreas({
        page,
        pageSize: mobile ? 6 : 10,
        projectId: projectId || undefined,
        keyword: keyword || undefined,
        areaType: areaType || undefined,
        status: status || undefined,
      })
      setResult(data)
      if (!data.records.length && page > 1) {
        setPage((value) => value - 1)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "作业区加载失败")
    } finally {
      setLoading(false)
    }
  }, [areaType, keyword, mobile, page, projectId, status])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  useEffect(() => {
    queueMicrotask(() => setSelected(new Set()))
  }, [areaType, keyword, page, projectId, status])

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

  const openCreate = (parent: WorkArea | null = null) => {
    setPresetParent(parent)
    setEditing(null)
  }

  const save = async (payload: WorkAreaSaveRequest) => {
    try {
      if (editing) {
        await updateWorkArea(editing.id, payload)
        toast.success("区域边界已更新，版本号已递增")
      } else {
        await createWorkArea(payload)
        toast.success("作业区已创建")
      }
      setEditing(undefined)
      setPresetParent(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存区域失败")
    }
  }

  const view = async (id: number) => {
    try {
      setViewing(await getWorkArea(id))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "区域详情加载失败")
    }
  }

  const remove = async (area: WorkArea) => {
    if (!window.confirm(`确认删除区域“${area.name}”？存在分区或任务时会被拒绝。`)) {
      return
    }
    try {
      await deleteWorkArea(area.id)
      toast.success("区域已删除")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除区域失败")
    }
  }

  const removeBatch = async () => {
    if (!selected.size || !window.confirm(`确认删除选中的 ${selected.size} 个区域？`)) {
      return
    }
    try {
      const data = await batchDeleteWorkAreas({ ids: [...selected] })
      if (data.failCount) {
        toast.warning(
          `成功 ${data.successCount} 个，失败 ${data.failCount} 个：${data.failures
            .map((item) => item.reason)
            .join("；")}`,
        )
      } else {
        toast.success(`已删除 ${data.successCount} 个区域`)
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
        eyebrow="M7 空间边界"
        title="作业区与二级分区"
        description="支持矩形、多边形和圆形边界。服务端校验坐标、自交、面积、父区域包含和同级重叠，版本变更不会覆盖已发布任务快照。"
        actionLabel="新建作业区"
        onAction={() => openCreate()}
      />

      <div className="grid gap-3 rounded-2xl bg-white p-3 ring-1 ring-emerald-950/5 lg:grid-cols-[1fr_200px_150px_130px_auto]">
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
            placeholder="搜索区域名称或编号"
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
          value={areaType}
          onChange={(event) => {
            setAreaType(event.target.value as AreaType | "")
            setPage(1)
          }}
        >
          <option value="">全部类型</option>
          <option value="RECT">矩形</option>
          <option value="POLYGON">多边形</option>
          <option value="CIRCLE">圆形</option>
        </select>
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
        emptyTitle="没有匹配的作业区"
        emptyDescription="先创建调查项目，再建立作业区和分区。边界不合法时服务端会给出具体原因。"
      >
        {mobile ? (
          <div className="space-y-3">
            {rows.map((area) => (
              <Card key={area.id} className="bg-white">
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 size-4"
                      checked={selected.has(area.id)}
                      onChange={() => toggle(area.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{area.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {area.projectName}
                            {area.parentName ? ` / ${area.parentName}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={area.status} label={area.statusName} />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {area.areaType} · V{area.version} · {area.taskCount} 项任务
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button size="sm" variant="outline" onClick={() => void view(area.id)}>
                      详情
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(area)}>
                      编辑
                    </Button>
                    {!area.parentId && (
                      <Button size="sm" variant="outline" onClick={() => openCreate(area)}>
                        <Layers3 data-icon="inline-start" />
                        分区
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(`${path}/tasks?workAreaId=${area.id}&projectId=${area.projectId}`)
                      }
                    >
                      任务
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => void remove(area)}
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
                    <TableHead>区域</TableHead>
                    <TableHead>项目 / 父区域</TableHead>
                    <TableHead>边界</TableHead>
                    <TableHead>任务数</TableHead>
                    <TableHead>版本</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((area) => (
                    <TableRow key={area.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selected.has(area.id)}
                          onChange={() => toggle(area.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{area.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {area.areaNo || `区域 #${area.id}`}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p>{area.projectName}</p>
                        <p className="text-xs text-muted-foreground">
                          {area.parentName || "顶层作业区"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-xs">
                          <MapPinned className="size-3.5 text-emerald-700" />
                          {area.areaType}
                        </span>
                      </TableCell>
                      <TableCell>
                        <button
                          className="text-emerald-700 hover:underline"
                          onClick={() =>
                            navigate(
                              `${path}/tasks?workAreaId=${area.id}&projectId=${area.projectId}`,
                            )
                          }
                        >
                          {area.taskCount}
                        </button>
                      </TableCell>
                      <TableCell>V{area.version}</TableCell>
                      <TableCell>
                        <StatusBadge status={area.status} label={area.statusName} />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => void view(area.id)}
                          >
                            <Eye />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setEditing(area)}
                          >
                            <Pencil />
                          </Button>
                          {!area.parentId && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openCreate(area)}
                            >
                              <Layers3 data-icon="inline-start" />
                              分区
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive"
                            onClick={() => void remove(area)}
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
      <WorkAreaFormDialog
        open={editing !== undefined}
        initial={editing || null}
        presetParent={presetParent}
        projects={projects}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(undefined)
            setPresetParent(null)
          }
        }}
        onSubmit={save}
      />
      <WorkAreaDetailDialog
        area={viewing}
        onClose={() => setViewing(null)}
        onPartition={(parent) => {
          setViewing(null)
          openCreate(parent)
        }}
        onTask={(area) => {
          setViewing(null)
          navigate(`${path}/tasks?workAreaId=${area.id}&projectId=${area.projectId}`)
        }}
      />
    </div>
  )
}

function WorkAreaFormDialog({
  open,
  initial,
  presetParent,
  projects,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  initial: WorkArea | null
  presetParent: WorkArea | null
  projects: FieldProject[]
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: WorkAreaSaveRequest) => Promise<void>
}) {
  const [projectId, setProjectId] = useState<number | "">("")
  const [projectAreas, setProjectAreas] = useState<WorkArea[]>([])
  const [parentId, setParentId] = useState<number | "">("")
  const [name, setName] = useState("")
  const [areaNo, setAreaNo] = useState("")
  const [areaType, setAreaType] = useState<AreaType>("POLYGON")
  const [centerLng, setCenterLng] = useState("116.350000")
  const [centerLat, setCenterLat] = useState("40.000000")
  const [radiusM, setRadiusM] = useState("500")
  const [boundaryJson, setBoundaryJson] = useState("")
  const [habitat, setHabitat] = useState("")
  const [focusSpecies, setFocusSpecies] = useState("")
  const [adminRegion, setAdminRegion] = useState("")
  const [description, setDescription] = useState("")
  const [leaderId, setLeaderId] = useState("")
  const [status, setStatus] = useState<ActiveStatus>("ACTIVE")
  const [allowOverlap, setAllowOverlap] = useState(false)
  const [pending, setPending] = useState(false)

  const loadProjectAreas = useCallback(async (id: number, applyInitial: boolean) => {
    try {
      const data = await listWorkAreas({ projectId: id, pageSize: 100 })
      setProjectAreas(data.records)
      if (applyInitial && initial?.parentId) setParentId(initial.parentId)
    } catch {
      setProjectAreas([])
    }
  }, [initial])

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      const nextProjectId =
        initial?.projectId ?? presetParent?.projectId ?? projects[0]?.id ?? ""
      setProjectId(nextProjectId)
      setParentId(initial?.parentId ?? presetParent?.id ?? "")
      setName(initial?.name ?? "")
      setAreaNo(initial?.areaNo ?? "")
      setAreaType(initial?.areaType ?? "POLYGON")
      setCenterLng(String(initial?.centerLng ?? presetParent?.centerLng ?? 116.35))
      setCenterLat(String(initial?.centerLat ?? presetParent?.centerLat ?? 40))
      setRadiusM(String(initial?.radiusM ?? 500))
      setBoundaryJson(initial?.boundaryJson ?? "")
      setHabitat(initial?.habitat ?? "")
      setFocusSpecies(initial?.focusSpecies ?? "")
      setAdminRegion(initial?.adminRegion ?? "")
      setDescription(initial?.description ?? "")
      setLeaderId(initial?.leaderId ? String(initial.leaderId) : "")
      setStatus(initial?.status ?? "ACTIVE")
      setAllowOverlap(false)
      if (nextProjectId) void loadProjectAreas(Number(nextProjectId), true)
    })
  }, [initial, loadProjectAreas, open, presetParent, projects])

  const createTemplate = () => {
    const lng = Number(centerLng) || 116.35
    const lat = Number(centerLat) || 40
    const delta = 0.002
    setBoundaryJson(
      JSON.stringify(
        {
          type: "Polygon",
          coordinates: [
            [
              [lng - delta, lat - delta],
              [lng + delta, lat - delta],
              [lng + delta, lat + delta],
              [lng - delta, lat + delta],
              [lng - delta, lat - delta],
            ],
          ],
        },
        null,
        2,
      ),
    )
  }

  const submit = async () => {
    if (!projectId) return
    setPending(true)
    try {
      await onSubmit({
        projectId: Number(projectId),
        parentId: parentId ? Number(parentId) : null,
        areaNo: areaNo.trim() || undefined,
        name: name.trim(),
        areaType,
        centerLng: centerLng ? Number(centerLng) : null,
        centerLat: centerLat ? Number(centerLat) : null,
        radiusM: areaType === "CIRCLE" && radiusM ? Number(radiusM) : null,
        boundaryJson: areaType === "CIRCLE" ? null : boundaryJson.trim(),
        leaderId: leaderId ? Number(leaderId) : null,
        habitat,
        focusSpecies,
        adminRegion,
        description,
        status,
        version: initial?.version,
        allowOverlap,
      })
      onOpenChange(false)
    } finally {
      setPending(false)
    }
  }

  const roots = projectAreas.filter((area) => area.parentId == null)
  const boundaryReady =
    areaType === "CIRCLE"
      ? Boolean(centerLng && centerLat && radiusM)
      : Boolean(boundaryJson.trim())

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{initial ? "修改作业区/分区" : "新建作业区/分区"}</DialogTitle>
          <DialogDescription>
            坐标统一 WGS84 六位小数；矩形和多边形保存闭合 GeoJSON Polygon。
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label>所属项目</Label>
            <select
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              value={projectId}
              disabled={Boolean(initial)}
              onChange={(event) => {
                const value = event.target.value ? Number(event.target.value) : ""
                setProjectId(value)
                setParentId("")
                if (value) void loadProjectAreas(Number(value), false)
              }}
            >
              <option value="">请选择项目</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label>父作业区</Label>
            <select
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              value={parentId}
              onChange={(event) =>
                setParentId(event.target.value ? Number(event.target.value) : "")
              }
            >
              <option value="">顶层作业区</option>
              {roots
                .filter((area) => area.id !== initial?.id)
                .map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label>区域名称</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>区域编号</Label>
            <Input value={areaNo} onChange={(event) => setAreaNo(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>边界类型</Label>
            <select
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              value={areaType}
              onChange={(event) => setAreaType(event.target.value as AreaType)}
            >
              <option value="RECT">矩形</option>
              <option value="POLYGON">多边形</option>
              <option value="CIRCLE">圆形</option>
            </select>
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
          <div className="grid gap-2">
            <Label>中心经度</Label>
            <Input value={centerLng} onChange={(event) => setCenterLng(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>中心纬度</Label>
            <Input value={centerLat} onChange={(event) => setCenterLat(event.target.value)} />
          </div>
          {areaType === "CIRCLE" && (
            <div className="grid gap-2">
              <Label>半径（米）</Label>
              <Input
                value={radiusM}
                inputMode="decimal"
                onChange={(event) => setRadiusM(event.target.value)}
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label>负责人用户 ID</Label>
            <Input
              value={leaderId}
              inputMode="numeric"
              onChange={(event) => setLeaderId(event.target.value)}
            />
          </div>
          {areaType !== "CIRCLE" && (
            <div className="grid gap-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label>边界 GeoJSON</Label>
                <Button type="button" variant="outline" size="sm" onClick={createTemplate}>
                  按中心点生成矩形
                </Button>
              </div>
              <Textarea
                value={boundaryJson}
                className="min-h-44 font-mono text-xs"
                placeholder='{"type":"Polygon","coordinates":[[[116.34,39.99],...]]}'
                onChange={(event) => setBoundaryJson(event.target.value)}
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <BoundaryPreview
              areaType={areaType}
              centerLng={centerLng ? Number(centerLng) : null}
              centerLat={centerLat ? Number(centerLat) : null}
              radiusM={radiusM ? Number(radiusM) : null}
              boundaryJson={boundaryJson}
            />
          </div>
          <div className="grid gap-2">
            <Label>主要生境</Label>
            <Input value={habitat} onChange={(event) => setHabitat(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>重点动植物</Label>
            <Input
              value={focusSpecies}
              onChange={(event) => setFocusSpecies(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>行政区划</Label>
            <Input
              value={adminRegion}
              onChange={(event) => setAdminRegion(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>区域说明</Label>
            <Input value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={allowOverlap}
              onChange={(event) => setAllowOverlap(event.target.checked)}
            />
            已确认允许与同级分区重叠
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={pending || !projectId || !name.trim() || !boundaryReady}
            onClick={() => void submit()}
          >
            {pending ? "正在校验并保存…" : "保存区域"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function WorkAreaDetailDialog({
  area,
  onClose,
  onPartition,
  onTask,
}: {
  area: WorkArea | null
  onClose: () => void
  onPartition: (area: WorkArea) => void
  onTask: (area: WorkArea) => void
}) {
  return (
    <Dialog open={area !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{area?.name}</DialogTitle>
          <DialogDescription>
            {area?.projectName} · {area?.areaType} · V{area?.version}
          </DialogDescription>
        </DialogHeader>
        {area && (
          <div className="space-y-4">
            <BoundaryPreview
              areaType={area.areaType}
              centerLng={area.centerLng}
              centerLat={area.centerLat}
              radiusM={area.radiusM}
              boundaryJson={area.boundaryJson}
            />
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <Info label="区域编号" value={area.areaNo || "—"} />
              <Info label="父区域" value={area.parentName || "顶层作业区"} />
              <Info label="主要生境" value={area.habitat || "—"} />
              <Info label="重点动植物" value={area.focusSpecies || "—"} />
              <Info label="行政区划" value={area.adminRegion || "—"} />
              <Info label="更新时间" value={formatDate(area.updatedAt)} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">子分区</p>
              {area.children?.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {area.children.map((child) => (
                    <div key={child.id} className="rounded-xl border bg-white p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{child.name}</span>
                        <StatusBadge status={child.status} label={child.statusName} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {child.areaType} · {child.taskCount} 项任务
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                  暂无子分区
                </p>
              )}
            </div>
          </div>
        )}
        <DialogFooter>
          {area && !area.parentId && (
            <Button variant="outline" onClick={() => onPartition(area)}>
              添加分区
            </Button>
          )}
          {area && (
            <Button variant="outline" onClick={() => onTask(area)}>
              查看区内任务
            </Button>
          )}
          <Button onClick={onClose}>关闭</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
