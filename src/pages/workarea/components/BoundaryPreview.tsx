import { AlertTriangle, MapPinned } from "lucide-react"

interface BoundaryPreviewProps {
  areaType: "RECT" | "POLYGON" | "CIRCLE"
  centerLng?: number | null
  centerLat?: number | null
  radiusM?: number | null
  boundaryJson?: string | null
}

export function BoundaryPreview({
  areaType,
  centerLng,
  centerLat,
  radiusM,
  boundaryJson,
}: BoundaryPreviewProps) {
  if (areaType === "CIRCLE") {
    if (centerLng == null || centerLat == null || !radiusM) {
      return <Notice text="填写圆心和半径后显示圆形范围。" />
    }
    return (
      <div className="rounded-2xl border bg-emerald-50/50 p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-900">
          <MapPinned className="size-4" />
          圆形区域
        </div>
        <div className="mt-3 grid place-items-center rounded-xl bg-white py-6">
          <div
            className="grid place-items-center rounded-full border-2 border-emerald-600 bg-emerald-100 text-center text-xs text-emerald-900"
            style={{
              width: Math.min(150, Math.max(64, radiusM / 2)),
              height: Math.min(150, Math.max(64, radiusM / 2)),
            }}
          >
            <span>
              {centerLng.toFixed(6)}, {centerLat.toFixed(6)}
              <br />R {radiusM.toFixed(0)}m
            </span>
          </div>
        </div>
      </div>
    )
  }

  const points = parsePolygon(boundaryJson)
  if ("error" in points) {
    return <Notice text={points.error} warning />
  }

  const xs = points.points.map((point) => point[0])
  const ys = points.points.map((point) => point[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const width = Math.max(maxX - minX, 0.000001)
  const height = Math.max(maxY - minY, 0.000001)
  const path = points.points
    .map(([lng, lat], index) => {
      const x = 8 + ((lng - minX) / width) * 84
      const y = 92 - ((lat - minY) / height) * 84
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(" ")

  return (
    <div className="rounded-2xl border bg-emerald-50/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-900">
          <MapPinned className="size-4" />
          {areaType === "RECT" ? "矩形边界预览" : "多边形边界预览"}
        </div>
        <span className="text-xs text-muted-foreground">
          {points.points.length} 个顶点
        </span>
      </div>
      <div className="mt-3 rounded-xl bg-white p-2">
        <svg viewBox="0 0 100 100" className="h-44 w-full" role="img">
          <defs>
            <pattern id="m7-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="currentColor"
                className="text-emerald-100"
                strokeWidth="0.4"
              />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#m7-grid)" />
          <path
            d={`${path} Z`}
            className="fill-emerald-200/70 stroke-emerald-700"
            strokeWidth="1.2"
          />
          {points.points.map(([lng, lat], index) => {
            const x = 8 + ((lng - minX) / width) * 84
            const y = 92 - ((lat - minY) / height) * 84
            return (
              <circle
                key={`${lng}-${lat}-${index}`}
                cx={x}
                cy={y}
                r="1.4"
                className="fill-amber-500"
              />
            )
          })}
        </svg>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
        WGS84 · 边界范围 {minX.toFixed(6)}～{maxX.toFixed(6)},{" "}
        {minY.toFixed(6)}～{maxY.toFixed(6)}
      </p>
    </div>
  )
}

function Notice({ text, warning = false }: { text: string; warning?: boolean }) {
  return (
    <div className="flex min-h-24 items-center gap-3 rounded-2xl border border-dashed bg-white px-4 text-sm text-muted-foreground">
      {warning ? (
        <AlertTriangle className="size-5 text-amber-600" />
      ) : (
        <MapPinned className="size-5 text-emerald-700" />
      )}
      {text}
    </div>
  )
}

function parsePolygon(
  json?: string | null,
): { points: Array<[number, number]> } | { error: string } {
  if (!json?.trim()) {
    return { error: "填写 GeoJSON Polygon 后显示边界预览。" }
  }
  try {
    const value = JSON.parse(json) as {
      type?: string
      coordinates?: unknown
    }
    if (value.type !== "Polygon" || !Array.isArray(value.coordinates)) {
      return { error: "GeoJSON 类型必须是 Polygon。" }
    }
    const ring = value.coordinates[0]
    if (!Array.isArray(ring) || ring.length < 4) {
      return { error: "多边形至少需要 4 个闭合坐标点。" }
    }
    const points = ring.map((item) => {
      if (
        !Array.isArray(item) ||
        item.length < 2 ||
        typeof item[0] !== "number" ||
        typeof item[1] !== "number"
      ) {
        throw new Error("坐标格式错误")
      }
      return [item[0], item[1]] as [number, number]
    })
    return { points }
  } catch {
    return { error: "边界 JSON 格式不正确，应为 { type: 'Polygon', coordinates: [...] }。" }
  }
}
