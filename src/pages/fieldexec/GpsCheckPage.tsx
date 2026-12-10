import { useEffect, useState } from 'react'
import { Crosshair, Loader2, MapPin, Navigation, ShieldCheck, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { checkGps, listGpsChecks } from '@/api/fieldExec'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { PageResult } from '@/types/common'
import type {
  GpsCheckQuery,
  GpsCheckRequest,
  GpsCheckResult,
  GpsCheckVO,
  LocationSource,
} from '@/types/fieldExec'
import {
  GPS_CHECK_RESULT_LABELS,
  LOCATION_SOURCE_LABELS,
} from '@/types/fieldExec'
import { hasAndroidBridge, requestNativeLocation } from '@/utils/androidBridge'
import { toLocalInput, toIsoLike } from './datetime'
import { FieldExecNav } from './FieldExecNav'

interface GpsCheckPageProps {
  mobile?: boolean
}

const EMPTY_FORM = {
  taskId: '',
  siteId: '',
  lng: '',
  lat: '',
  accuracyMeters: '15',
  radiusMeters: '50',
  siteLng: '',
  siteLat: '',
  source: 'GPS_SYSTEM' as LocationSource,
  manualOverride: false,
  correctedLng: '',
  correctedLat: '',
  overrideReason: '',
  unitId: '',
}

function resultVariant(result: GpsCheckResult): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (result === 'ARRIVED') return 'default'
  if (result === 'EXCEPTION' || result === 'LOW_ACCURACY') return 'destructive'
  if (result === 'NOT_ARRIVED') return 'secondary'
  return 'outline'
}

export function GpsCheckPage({ mobile = false }: GpsCheckPageProps) {
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [locateTime, setLocateTime] = useState(toLocalInput(new Date()))
  const [locating, setLocating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<GpsCheckVO | null>(null)
  const [query, setQuery] = useState<GpsCheckQuery>({ page: 1, pageSize: 10 })
  const [pageData, setPageData] = useState<PageResult<GpsCheckVO>>({
    records: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 1,
  })

  const loadHistory = async () => {
    try {
      setPageData(await listGpsChecks(query))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '核验记录加载失败')
    }
  }

  useEffect(() => {
    void loadHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.page, query.pageSize, query.checkResult])

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  /**
   * 获取当前位置，填入 WGS84 六位小数坐标（真实设备来源）。
   * App 环境（WebView）优先调用原生 GPS 桥接 window.AndroidBridge.getLocation()，
   * 由原生层申请定位权限并返回设备 GPS；桌面浏览器开发预览时才回退到 HTML5 定位。
   * 两条路径都标注 GPS_SYSTEM（设备实测），且不改原始坐标、不触发人工补位。
   */
  const locate = async () => {
    setLocating(true)

    // App 内：走原生定位桥接
    if (hasAndroidBridge()) {
      try {
        const native = await requestNativeLocation()
        setForm((prev) => ({
          ...prev,
          lng: native.longitude.toFixed(6),
          lat: native.latitude.toFixed(6),
          accuracyMeters:
            native.accuracy !== undefined && Number.isFinite(native.accuracy)
              ? native.accuracy.toFixed(2)
              : prev.accuracyMeters,
          source: 'GPS_SYSTEM',
          manualOverride: false,
        }))
        setLocateTime(toLocalInput(new Date()))
        toast.success('已获取设备原生 GPS 坐标（WGS84，保留 6 位小数）')
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : '原生定位失败，可用地图选点/手工输入并标注来源',
        )
      } finally {
        setLocating(false)
      }
      return
    }

    // 桌面浏览器预览：HTML5 定位兜底
    if (!navigator.geolocation) {
      setLocating(false)
      toast.error('当前环境不支持定位，请手动输入坐标')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { longitude, latitude, accuracy } = position.coords
        setForm((prev) => ({
          ...prev,
          lng: longitude.toFixed(6),
          lat: latitude.toFixed(6),
          accuracyMeters: accuracy.toFixed(2),
          source: 'GPS_SYSTEM',
          manualOverride: false,
        }))
        setLocateTime(toLocalInput(new Date(position.timestamp)))
        setLocating(false)
        toast.success('已获取设备坐标（WGS84，保留 6 位小数）')
      },
      () => {
        setLocating(false)
        toast.error('定位失败或权限被拒绝，可用地图选点/手工输入并标注来源')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const submit = async () => {
    if (!form.taskId.trim()) {
      toast.error('请填写任务 ID')
      return
    }
    if (!form.lng.trim() || !form.lat.trim()) {
      toast.error('请填写经纬度')
      return
    }
    const payload: GpsCheckRequest = {
      taskId: Number(form.taskId),
      siteId: form.siteId ? Number(form.siteId) : null,
      lng: form.lng,
      lat: form.lat,
      accuracyMeters: form.accuracyMeters || null,
      locateTime: toIsoLike(locateTime),
      coordinateSystem: 'WGS84',
      source: form.source,
      radiusMeters: form.radiusMeters || null,
      siteLng: form.siteLng || null,
      siteLat: form.siteLat || null,
      manualOverride: form.manualOverride,
      correctedLng: form.manualOverride ? form.correctedLng || null : null,
      correctedLat: form.manualOverride ? form.correctedLat || null : null,
      overrideReason: form.manualOverride ? form.overrideReason || null : null,
      unitId: form.unitId ? Number(form.unitId) : null,
    }
    setSubmitting(true)
    try {
      const created = await checkGps(payload)
      setResult(created)
      toast.success(`核验完成：${created.checkResultName}`)
      void loadHistory()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '提交核验失败')
    } finally {
      setSubmitting(false)
    }
  }

  const formCard = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <Crosshair className="size-4" />
          上报位置并核验到达
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="gps-task">任务 ID</Label>
            <Input
              id="gps-task"
              inputMode="numeric"
              value={form.taskId}
              onChange={(event) => setField('taskId', event.target.value)}
              placeholder="例如 1"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-site">必到点位 ID（可选）</Label>
            <Input
              id="gps-site"
              inputMode="numeric"
              value={form.siteId}
              onChange={(event) => setField('siteId', event.target.value)}
              placeholder="例如 3"
            />
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={locating}
          onClick={locate}
        >
          {locating ? <Loader2 className="size-3.5 animate-spin" /> : <Navigation className="size-3.5" />}
          {locating ? '定位中…' : '获取当前设备位置'}
        </Button>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="gps-lng">经度（WGS84，6 位小数）</Label>
            <Input
              id="gps-lng"
              value={form.lng}
              onChange={(event) => setField('lng', event.target.value)}
              placeholder="例如 116.123456"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-lat">纬度（WGS84，6 位小数）</Label>
            <Input
              id="gps-lat"
              value={form.lat}
              onChange={(event) => setField('lat', event.target.value)}
              placeholder="例如 40.123456"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-accuracy">定位精度（米）</Label>
            <Input
              id="gps-accuracy"
              inputMode="decimal"
              value={form.accuracyMeters}
              onChange={(event) => setField('accuracyMeters', event.target.value)}
              placeholder="例如 15"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-time">定位时间</Label>
            <Input
              id="gps-time"
              type="datetime-local"
              value={locateTime}
              onChange={(event) => setLocateTime(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>坐标来源</Label>
            <Select
              value={form.source}
              onValueChange={(value) => setField('source', value as LocationSource)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{LOCATION_SOURCE_LABELS[form.source]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LOCATION_SOURCE_LABELS) as LocationSource[]).map((item) => (
                  <SelectItem key={item} value={item}>
                    {LOCATION_SOURCE_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-radius">到达半径（米，30~300）</Label>
            <Input
              id="gps-radius"
              inputMode="decimal"
              value={form.radiusMeters}
              onChange={(event) => setField('radiusMeters', event.target.value)}
              placeholder="例如 50"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-site-lng">目标点经度（可选）</Label>
            <Input
              id="gps-site-lng"
              value={form.siteLng}
              onChange={(event) => setField('siteLng', event.target.value)}
              placeholder="例如 116.123000"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gps-site-lat">目标点纬度（可选）</Label>
            <Input
              id="gps-site-lat"
              value={form.siteLat}
              onChange={(event) => setField('siteLat', event.target.value)}
              placeholder="例如 40.123000"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-3 py-2.5">
          <div>
            <p className="text-sm font-medium">人工补位 / 地图选点</p>
            <p className="text-xs text-muted-foreground">
              信号差时补位：原始坐标与修正坐标分开存，不标记为 GPS 实测、不自动判到达
            </p>
          </div>
          <Checkbox
            checked={form.manualOverride}
            onCheckedChange={(checked) => setField('manualOverride', Boolean(checked))}
          />
        </label>

        {form.manualOverride ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="gps-fix-lng">补位经度</Label>
              <Input
                id="gps-fix-lng"
                value={form.correctedLng}
                onChange={(event) => setField('correctedLng', event.target.value)}
                placeholder="例如 116.124000"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="gps-fix-lat">补位纬度</Label>
              <Input
                id="gps-fix-lat"
                value={form.correctedLat}
                onChange={(event) => setField('correctedLat', event.target.value)}
                placeholder="例如 40.124000"
              />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="gps-reason">补位原因</Label>
              <Textarea
                id="gps-reason"
                value={form.overrideReason}
                onChange={(event) => setField('overrideReason', event.target.value)}
                placeholder="例如：密林下 GPS 信号弱，依据地图 landmarks 人工确认位置"
                rows={2}
              />
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={submitting} onClick={() => void submit()}>
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
            {submitting ? '核验中…' : '提交核验'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setForm({ ...EMPTY_FORM })
              setResult(null)
              setLocateTime(toLocalInput(new Date()))
            }}
          >
            重置
          </Button>
        </div>
      </CardContent>
    </Card>
  )

  const resultCard = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <MapPin className="size-4" />
          核验结果
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {result ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Badge variant={resultVariant(result.checkResult)} className="text-sm">
                {result.checkResultName}
              </Badge>
              <span className="text-xs text-muted-foreground">记录 #{result.id}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">实测距离</p>
                <p className="font-semibold">{result.distanceMeters ?? '—'} 米</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">到达半径</p>
                <p className="font-semibold">{result.radiusMeters ?? '—'} 米</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">是否 GPS 实测</p>
                <p className="font-semibold">{result.gpsActual ? '是' : '否'}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">位置来源</p>
                <p className="font-semibold">{result.sourceName}</p>
              </div>
              <div className="col-span-2 rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">上报坐标</p>
                <p className="font-mono font-semibold">
                  {result.coordinateSystem} {result.lng}, {result.lat}
                </p>
              </div>
            </div>
            {result.gpsActual === false ? (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>该记录非 GPS 实测（人工补位/例外），仅作留痕，未自动判定到达。</span>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
            <Crosshair className="size-8 opacity-40" />
            <p>填写坐标并提交核验后，判定结果显示在这里</p>
          </div>
        )}
      </CardContent>
    </Card>
  )

  const historyCard = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2">
            <MapPin className="size-4" />
            核验记录
          </span>
          <Select
            value={query.checkResult ?? 'ALL'}
            onValueChange={(value) =>
              setQuery((prev) => ({
                ...prev,
                page: 1,
                checkResult: value === 'ALL' ? undefined : (value as GpsCheckResult),
              }))
            }
          >
            <SelectTrigger size="sm" className="w-[130px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">全部结果</SelectItem>
              {(Object.keys(GPS_CHECK_RESULT_LABELS) as GpsCheckResult[]).map((item) => (
                <SelectItem key={item} value={item}>
                  {GPS_CHECK_RESULT_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {pageData.records.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">暂无核验记录</p>
        ) : (
          <div className="space-y-2">
            {pageData.records.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <Badge variant={resultVariant(row.checkResult)}>{row.checkResultName}</Badge>
                  <span className="text-muted-foreground">#{row.id} · 任务 {row.taskId}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{row.distanceMeters ?? '—'} m</span>
                  <span>{row.sourceName}</span>
                  {row.gpsActual === false ? (
                    <Badge variant="outline" className="text-[10px]">非实测</Badge>
                  ) : null}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
              <span>共 {pageData.total} 条</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={pageData.page <= 1}
                  onClick={() => setQuery((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
                >
                  上一页
                </Button>
                <span>{pageData.page} / {pageData.totalPages}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={pageData.page >= pageData.totalPages}
                  onClick={() => setQuery((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
                >
                  下一页
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (mobile) {
    return (
      <div className="space-y-4 pb-4">
        <h1 className="text-base font-semibold">GPS 到达核验</h1>
        <FieldExecNav mobile />
        {formCard}
        {resultCard}
        {historyCard}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Crosshair className="size-5" />
          GPS 到达核验
        </h1>
        <p className="text-sm text-muted-foreground">
          上报设备 WGS84 坐标，服务端判定是否到达必到点；人工补位与 GPS 实测分开存，绝不冒充实测。
        </p>
        <FieldExecNav mobile={mobile} />
      </header>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-4">{formCard}</div>
        <div className="space-y-4">{resultCard}</div>
      </div>
      {historyCard}
    </div>
  )
}
