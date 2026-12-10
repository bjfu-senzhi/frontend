import { useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Download } from 'lucide-react'
import { expertMockEnabled, longId } from '@/api/expert'
import { getFileDownloadUrl, getFilePreviewUrl } from '@/api/file'
import { useAuth } from '@/stores/authStore'
import { MediaUploader } from '@/components/common/MediaUploader'
import { SimulationBadge } from '@/components/common/SimulationBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { FileMetadataVO } from '@/types/common'
import type { FileSummary, LongId } from '@/types/expert'
import { labels } from '../labels'

export function State({ value, verification = false }: { value: string; verification?: boolean }) {
  const label = verification && value === 'PENDING_REVIEW' ? '待复核' : labels[value] ?? value
  const variant = ['APPROVED', 'CONFIRMED', 'ANSWERED'].includes(value) ? 'default'
    : ['DECLINED', 'REJECTED'].includes(value) ? 'destructive'
      : ['CLOSED', 'COMPLETED'].includes(value) ? 'outline' : 'secondary'
  return <Badge variant={variant}>{label}</Badge>
}

export function Page({ prefix, title, description, children }: { prefix: string; title: string; description?: string; children: ReactNode }) {
  const { user, isSuperAdmin } = useAuth()
  const admin = isSuperAdmin || user?.roles.includes('SYS_ADMIN')
  return <section className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5">
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description ? <p className="max-w-3xl text-sm text-muted-foreground">{description}</p> : null}
      {expertMockEnabled ? <SimulationBadge label="M6 模拟模式 · 业务数据仅用于开发" /> : null}
    </div>
    <nav aria-label="专家协作" className="flex flex-wrap gap-2">
      <ActionLink to={prefix + '/expert'}>公开问答</ActionLink>
      <ActionLink to={prefix + '/expert/questions'}>我的提问</ActionLink>
      <ActionLink to={prefix + '/expert/apply'}>专家认证</ActionLink>
      <ActionLink to={prefix + '/expert/verifications'}>我的复核</ActionLink>
      {user?.roles.includes('EXPERT') ? <ActionLink to={prefix + '/expert/workbench'}>专家工作台</ActionLink> : null}
      {admin ? <ActionLink to={prefix + '/admin/experts'}>专家管理</ActionLink> : null}
    </nav>
    {children}
  </section>
}

export function ActionLink({ to, children, primary = false, state }: {
  to: string; children: ReactNode; primary?: boolean; state?: { scopedId: string; taskId?: string; unitId?: string }
}) {
  return <Link to={to} state={state} className={buttonVariants({ variant: primary ? 'default' : 'outline' })}>
    {children}
  </Link>
}

export function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <Card className="min-w-0">
    <CardHeader><CardTitle>{title}</CardTitle>{description ? <CardDescription>{description}</CardDescription> : null}</CardHeader>
    <CardContent className="flex min-w-0 flex-col gap-4">{children}</CardContent>
  </Card>
}

export function ErrorBox({ message, retry }: { message?: string; retry?: () => void }) {
  if (!message) return null
  return <Alert variant="destructive" role="alert">
    <AlertCircle />
    <AlertTitle>操作未完成</AlertTitle>
    <AlertDescription className="flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]">
      {message} {retry ? <Button type="button" size="sm" variant="outline" onClick={retry}>重试</Button> : null}
    </AlertDescription>
  </Alert>
}

export function Loading() { return <Skeleton className="h-28 w-full" aria-label="正在加载" /> }
export function NoHistory({ title }: { title: string }) { return <EmptyState title={title} description="新的记录将在这里显示。" /> }

export function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="flex min-w-0 flex-col gap-2"><Label htmlFor={id}>{label}</Label>{children(id)}</div>
}

export function Timestamp({ value }: { value?: string | null }) {
  return <span className="text-xs text-muted-foreground">{value ? value.replace('T', ' ').slice(0, 16) : '—'}</span>
}

function fileUrl(id: LongId, preview: boolean) {
  const safe = longId(id)
  if (typeof safe === 'number') return preview ? getFilePreviewUrl(safe) : getFileDownloadUrl(safe)
  return '/api/files/' + encodeURIComponent(safe) + (preview ? '/preview' : '/download')
}

function EvidenceItem({ file }: { file: FileSummary }) {
  const [unavailable, setUnavailable] = useState(false)
  return <li className="flex min-w-0 flex-col items-start gap-2 rounded-lg border p-3">
      <a href={fileUrl(file.id, false)} className="flex max-w-full items-start gap-2 text-sm text-primary hover:underline">
        <Download className="mt-1 size-4 shrink-0" aria-hidden="true" />
        <span className="[overflow-wrap:anywhere]">{file.name}</span>
      </a>
      {!unavailable && file.mediaType?.startsWith('image/') ? <img loading="lazy" src={fileUrl(file.id, true)} alt={file.name}
        className="max-h-56 max-w-full rounded-md object-contain" onError={() => setUnavailable(true)} /> : null}
      {!unavailable && file.mediaType?.startsWith('audio/') ? <audio controls preload="none" className="w-full max-w-full"
        src={fileUrl(file.id, true)} aria-label={file.name} onError={() => setUnavailable(true)} /> : null}
      {unavailable ? <p role="status" className="text-sm text-muted-foreground">无法预览此附件，请检查文件是否可访问。</p> : null}
  </li>
}

export function Evidence({ files }: { files: FileSummary[] }) {
  if (!files.length) return null
  return <ul className="grid min-w-0 gap-2">
    {files.map((file) => <EvidenceItem key={String(file.id)} file={file} />)}
  </ul>
}

const audioImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg']

export function Uploads({ files, onChange, onHold, proof = false, disabled = false }: {
  files: FileMetadataVO[]; onChange: (files: FileMetadataVO[]) => void
  onHold: (value: boolean) => void; proof?: boolean; disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const attempt = useRef(0)
  const [ticket, setTicket] = useState(0)
  function close() { attempt.current++; setOpen(false); onHold(false) }
  return <div className="flex min-w-0 flex-col gap-2">
    <p className="text-sm font-medium">{proof ? '资格证明（私密）' : '附件（私密）'}</p>
    <ul className="flex flex-col gap-1">
      {files.map((file) => <li key={String(file.id)} className="flex min-w-0 items-start justify-between gap-2 rounded-md border p-2 text-sm">
        <span className="[overflow-wrap:anywhere]">{file.originalName}</span>
        <Button type="button" variant="ghost" size="sm" disabled={disabled || open}
          onClick={() => onChange(files.filter((item) => item.id !== file.id))}>移除</Button>
      </li>)}
    </ul>
    <ErrorBox message={error} />
    {open ? <>
      <MediaUploader accessScope="PRIVATE" disabled={disabled} label="选择私密文件"
        accept={proof ? undefined : 'image/*,audio/*'} allowedExtensions={proof ? undefined : audioImage}
        onUploaded={(file) => {
          if (attempt.current !== ticket) return
          try {
            longId(file.id)
            setError(undefined)
            if (!files.some((item) => String(item.id) === String(file.id))) onChange([...files, file])
          } catch { setError('文件编号超出浏览器可安全处理的范围。') }
          close()
        }} />
      <Button type="button" variant="ghost" className="self-start" onClick={close}>取消添加</Button>
    </> : <Button type="button" variant="outline" className="self-start" disabled={disabled || files.length >= 10}
      onClick={() => { setTicket(++attempt.current); setOpen(true); onHold(true) }}>{files.length >= 10 ? '已达到 10 个附件上限' : '添加文件'}</Button>}
  </div>
}
