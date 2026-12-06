import type { ReactNode } from "react"
import { ChevronLeft, ChevronRight, Inbox, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { PageResult } from "@/types/orgAreaPlan"

export function PageIntro({
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  mobile = false,
}: {
  eyebrow: string
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  mobile?: boolean
}) {
  return (
    <section className="overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_85%_20%,rgba(251,191,36,.32),transparent_28%),linear-gradient(120deg,#14532d,#166534_55%,#3f6212)] px-5 py-6 text-white shadow-sm md:px-10 md:py-9">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div className="max-w-3xl">
          <Badge className="mb-3 bg-white/15 text-white">{eyebrow}</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/85">
            {description}
          </p>
        </div>
        {actionLabel && onAction && (
          <Button
            size="lg"
            className="w-full bg-amber-400 text-emerald-950 hover:bg-amber-300 md:w-auto"
            onClick={onAction}
          >
            <Plus data-icon="inline-start" />
            {actionLabel}
          </Button>
        )}
      </div>
      {mobile && (
        <p className="mt-4 text-[11px] text-emerald-100/70">
          支持触屏表单、卡片列表和移动分页
        </p>
      )}
    </section>
  )
}

export function StatusBadge({
  status,
  label,
}: {
  status: string
  label?: string
}) {
  const style =
    status === "ACTIVE" || status === "COMPLETED"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : status === "IN_PROGRESS" || status === "PENDING_START"
        ? "border-sky-200 bg-sky-50 text-sky-800"
        : status === "NEED_FIX" || status === "PENDING_ACCEPTANCE"
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : status === "CANCELLED" || status === "INACTIVE"
            ? "border-rose-200 bg-rose-50 text-rose-800"
            : "border-slate-200 bg-slate-50 text-slate-700"
  return (
    <Badge variant="outline" className={style}>
      {label ?? status}
    </Badge>
  )
}

export function ListState({
  loading,
  empty,
  emptyTitle,
  emptyDescription,
  children,
}: {
  loading: boolean
  empty: boolean
  emptyTitle: string
  emptyDescription: string
  children: ReactNode
}) {
  if (loading) {
    return (
      <div className="grid gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-20 animate-pulse rounded-2xl bg-white"
          />
        ))}
      </div>
    )
  }
  if (empty) {
    return (
      <Card className="border-dashed bg-white/70">
        <CardContent className="flex flex-col items-center py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Inbox className="size-6" />
          </span>
          <h3 className="mt-4 font-semibold">{emptyTitle}</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {emptyDescription}
          </p>
        </CardContent>
      </Card>
    )
  }
  return children
}

export function Pager<T>({
  result,
  onPageChange,
}: {
  result: PageResult<T> | null
  onPageChange: (page: number) => void
}) {
  if (!result || result.totalPages <= 1) {
    return null
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button
        variant="outline"
        size="icon"
        disabled={result.page <= 1}
        onClick={() => onPageChange(result.page - 1)}
      >
        <ChevronLeft />
      </Button>
      <span className="text-sm text-muted-foreground">
        第 {result.page} / {result.totalPages} 页 · 共 {result.total} 条
      </span>
      <Button
        variant="outline"
        size="icon"
        disabled={result.page >= result.totalPages}
        onClick={() => onPageChange(result.page + 1)}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}

