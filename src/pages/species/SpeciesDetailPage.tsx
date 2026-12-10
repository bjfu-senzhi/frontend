import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Leaf, Pencil, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { listSamples } from '@/api/sample'
import {
  applyRevision,
  deleteSpecies,
  getSpecies,
  listSpeciesRevisions,
  toggleFavorite,
} from '@/api/species'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/stores/authStore'
import type { SampleVO } from '@/types/sample'
import { SAMPLE_SOURCE_LABELS } from '@/types/sample'
import type { RevisionStatus, Species, SpeciesRevision } from '@/types/species'
import { formatDateTime } from '@/utils/format'
import { formatChanges } from './formatChanges'

function StatusBadge({ status }: { status: RevisionStatus }) {
  if (status === 'APPROVED') {
    return (
      <Badge
        variant="secondary"
        className="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
      >
        已通过
      </Badge>
    )
  }
  if (status === 'REJECTED') {
    return <Badge variant="destructive">已驳回</Badge>
  }
  return (
    <Badge
      variant="secondary"
      className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
    >
      待审核
    </Badge>
  )
}

export function SpeciesDetailPage() {
  const { id } = useParams()
  const speciesId = Number(id)
  const navigate = useNavigate()
  const { user, isAdmin, hasRole } = useAuth()
  const canEdit = isAdmin || hasRole('EXPERT')

  const [species, setSpecies] = useState<Species | null>(null)
  const [revisions, setRevisions] = useState<SpeciesRevision[]>([])
  const [samples, setSamples] = useState<SampleVO[]>([])
  const [sampleTotal, setSampleTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    habitat: '',
    morphology: '',
    intro: '',
    reason: '',
  })

  const loadSpecies = useCallback(async () => {
    if (!Number.isFinite(speciesId)) return
    try {
      setSpecies(await getSpecies(speciesId))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '物种加载失败')
    } finally {
      setLoading(false)
    }
  }, [speciesId])

  const loadRevisions = useCallback(async () => {
    if (!Number.isFinite(speciesId)) return
    try {
      setRevisions(await listSpeciesRevisions(speciesId))
    } catch {
      setRevisions([])
    }
  }, [speciesId])

  useEffect(() => {
    void loadSpecies()
    void loadRevisions()
  }, [loadSpecies, loadRevisions])

  useEffect(() => {
    if (!user || !Number.isFinite(speciesId)) return
    let cancelled = false
    listSamples({ speciesId, page: 1, pageSize: 5 })
      .then((data) => {
        if (cancelled) return
        setSamples(data.records)
        setSampleTotal(data.total)
      })
      .catch(() => {
        /* 样本接口仅登录可用，失败时不阻塞详情页 */
      })
    return () => {
      cancelled = true
    }
  }, [user, speciesId])

  const handleFavorite = async () => {
    try {
      const favorited = await toggleFavorite(speciesId)
      setSpecies((prev) =>
        prev
          ? {
              ...prev,
              favorited,
              favoriteCount: prev.favoriteCount + (favorited ? 1 : -1),
            }
          : prev,
      )
      toast.success(favorited ? '已加入收藏' : '已取消收藏')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '操作失败')
    }
  }

  const handleDelete = async () => {
    if (!confirm('确定删除该物种吗？')) return
    try {
      await deleteSpecies(speciesId)
      toast.success('删除成功')
      navigate('/species')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const handleApplyRevision = async () => {
    if (!form.reason.trim()) {
      toast.error('请填写修订理由')
      return
    }
    const changes: Record<string, string> = {}
    if (form.habitat.trim()) changes.habitat = form.habitat.trim()
    if (form.morphology.trim()) changes.morphology = form.morphology.trim()
    if (form.intro.trim()) changes.intro = form.intro.trim()
    if (Object.keys(changes).length === 0) {
      toast.error('至少填写一项要修订的内容')
      return
    }
    setSubmitting(true)
    try {
      await applyRevision({
        speciesId,
        reason: form.reason.trim(),
        changes,
      })
      toast.success('提交成功，等待审核')
      setDialogOpen(false)
      setForm({ habitat: '', morphology: '', intro: '', reason: '' })
      void loadRevisions()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '提交失败')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="py-16 text-center text-muted-foreground">加载中…</div>
  }
  if (!species) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        物种不存在或已删除
        <div className="mt-3">
          <Button variant="outline" onClick={() => navigate('/species')}>
            返回物种列表
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft /> 返回
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-6 sm:flex-row">
          <div className="flex size-40 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-700 dark:from-emerald-500/20 dark:to-emerald-500/10 dark:text-emerald-300">
            <Leaf className="size-16" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{species.cnName}</h1>
            <div className="mt-1 italic text-muted-foreground">
              {species.scientificName}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {species.protectedLevel && species.protectedLevel !== '无' && (
                <Badge
                  variant="secondary"
                  className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  {species.protectedLevel}
                </Badge>
              )}
              {species.status === 1 ? (
                <Badge
                  variant="secondary"
                  className="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  已发布
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  草稿
                </Badge>
              )}
              <Badge variant="secondary">属：{species.taxon?.name ?? '—'}</Badge>
            </div>

            <div className="mt-4 rounded-md border border-dashed bg-emerald-50/60 px-3 py-2 text-xs text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
              分类路径：{species.taxon?.path || species.taxon?.name || '—'} &gt;{' '}
              {species.cnName}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span>浏览 {species.viewCount}</span>
              <span>收藏 {species.favoriteCount}</span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {user ? (
                <Button
                  variant={species.favorited ? 'default' : 'outline'}
                  onClick={handleFavorite}
                >
                  <Star className={species.favorited ? 'fill-current' : undefined} />
                  {species.favorited ? '已收藏' : '收藏'}
                </Button>
              ) : (
                <Button variant="outline" render={<Link to="/login" />}>
                  登录后收藏
                </Button>
              )}

              {user && (
                <Button variant="outline" onClick={() => setDialogOpen(true)}>
                  申请资料修订
                </Button>
              )}

              {canEdit && (
                <Button
                  variant="outline"
                  onClick={() => navigate(`/species/${speciesId}/edit`)}
                >
                  <Pencil /> 编辑
                </Button>
              )}

              {isAdmin && (
                <Button variant="destructive" onClick={handleDelete}>
                  <Trash2 /> 删除
                </Button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link
                className="text-emerald-700 hover:underline dark:text-emerald-300"
                to={`/identify?speciesId=${speciesId}`}
              >
                识图识别 →
              </Link>
              <Link
                className="text-emerald-700 hover:underline dark:text-emerald-300"
                to={`/qa?speciesId=${speciesId}`}
              >
                智能问答 →
              </Link>
              <Link
                className="text-emerald-700 hover:underline dark:text-emerald-300"
                to={`/expert?speciesId=${speciesId}`}
              >
                专家求证 →
              </Link>
              <Link
                className="text-emerald-700 hover:underline dark:text-emerald-300"
                to={`/knowledge?speciesId=${speciesId}`}
              >
                知识关系 →
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>物种档案</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {(
            [
              ['别名', species.alias],
              ['生境', species.habitat],
              ['形态特征', species.morphology],
              ['简介', species.intro],
              ['资料来源', species.source],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <div className="mb-1 font-medium text-emerald-900 dark:text-emerald-200">
                {label}
              </div>
              <div className="whitespace-pre-wrap text-muted-foreground">
                {value || '—'}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>相关样本</CardTitle>
          {user && (
            <Link
              className="text-xs text-emerald-700 hover:underline dark:text-emerald-300"
              to="/samples"
            >
              进入样本中心（共 {sampleTotal} 条）→
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {!user ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              <Link className="text-emerald-700 hover:underline" to="/login">
                登录
              </Link>
              后可查看该物种的图像与音频样本
            </div>
          ) : samples.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              暂无关联样本
            </div>
          ) : (
            <div className="divide-y">
              {samples.map((sample) => (
                <div
                  key={sample.id}
                  className="flex flex-wrap items-center gap-2 py-2 text-sm"
                >
                  <Badge variant="secondary">{sample.sampleTypeName}</Badge>
                  <span className="text-muted-foreground">
                    {SAMPLE_SOURCE_LABELS[sample.sourceType] ?? sample.sourceTypeName}
                  </span>
                  {sample.pending && <Badge variant="outline">待鉴定</Badge>}
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {sample.remark || '—'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(sample.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>资料修订记录</CardTitle>
          <span className="text-xs text-muted-foreground">审核通过后才回写物种档案</span>
        </CardHeader>
        <CardContent>
          {revisions.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              暂无修订记录
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>提交人</TableHead>
                  <TableHead>理由</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>审核意见</TableHead>
                  <TableHead>变更内容</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revisions.map((revision) => (
                  <TableRow key={revision.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(revision.createdAt)}
                    </TableCell>
                    <TableCell>{revision.applicantName}</TableCell>
                    <TableCell>{revision.reason}</TableCell>
                    <TableCell>
                      <StatusBadge status={revision.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {revision.reviewerName ? `${revision.reviewerName}：` : ''}
                      {revision.reviewComment || '—'}
                    </TableCell>
                    <TableCell>
                      <code
                        className="block max-w-64 truncate rounded bg-muted px-2 py-1 text-xs"
                        title={formatChanges(revision.changesJson)}
                      >
                        {formatChanges(revision.changesJson)}
                      </code>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>申请资料修订</DialogTitle>
            <DialogDescription>
              只填需要修改的字段；提交后由管理员审核，通过后自动回写。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>生境（当前：{species.habitat || '—'}）</Label>
              <Input
                placeholder="不修改请留空"
                value={form.habitat}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, habitat: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>形态特征</Label>
              <Textarea
                rows={2}
                placeholder="不修改请留空"
                value={form.morphology}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, morphology: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>简介</Label>
              <Textarea
                rows={2}
                placeholder="不修改请留空"
                value={form.intro}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, intro: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                修订理由 <span className="text-destructive">*</span>
              </Label>
              <Input
                placeholder="例如：补充迁徙路线，出处《中国鸟类志》"
                value={form.reason}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, reason: event.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button disabled={submitting} onClick={handleApplyRevision}>
              {submitting ? '提交中…' : '提交审核'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
