import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import {
  createSpecies,
  getSpecies,
  listGenusOptions,
  updateSpecies,
} from '@/api/species'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { SpeciesSavePayload, Taxon } from '@/types/species'
import { PROTECTED_LEVELS } from '@/types/species'

interface FormState {
  taxonId: string
  cnName: string
  scientificName: string
  alias: string
  protectedLevel: string
  habitat: string
  morphology: string
  intro: string
  source: string
  status: string
}

const EMPTY: FormState = {
  taxonId: '',
  cnName: '',
  scientificName: '',
  alias: '',
  protectedLevel: '无',
  habitat: '',
  morphology: '',
  intro: '',
  source: '',
  status: '1',
}

export function SpeciesFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const speciesId = Number(id)
  const navigate = useNavigate()

  const [form, setForm] = useState<FormState>(EMPTY)
  const [genera, setGenera] = useState<Taxon[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    listGenusOptions()
      .then((list) => {
        if (!cancelled) setGenera(list)
      })
      .catch(() => {
        if (!cancelled) toast.error('分类选项加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isEdit || !Number.isFinite(speciesId)) return
    let cancelled = false
    getSpecies(speciesId)
      .then((species) => {
        if (cancelled) return
        setForm({
          taxonId: String(species.taxonId ?? ''),
          cnName: species.cnName ?? '',
          scientificName: species.scientificName ?? '',
          alias: species.alias ?? '',
          protectedLevel: species.protectedLevel || '无',
          habitat: species.habitat ?? '',
          morphology: species.morphology ?? '',
          intro: species.intro ?? '',
          source: species.source ?? '',
          status: String(species.status ?? 1),
        })
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '物种加载失败')
        }
      })
    return () => {
      cancelled = true
    }
  }, [isEdit, speciesId])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!form.taxonId) {
      setError('请选择所属分类（属）')
      return
    }
    if (!form.cnName.trim()) {
      setError('中文名不能为空')
      return
    }
    if (!form.scientificName.trim()) {
      setError('学名不能为空')
      return
    }

    const payload: SpeciesSavePayload = {
      taxonId: Number(form.taxonId),
      cnName: form.cnName.trim(),
      scientificName: form.scientificName.trim(),
      alias: form.alias.trim() || null,
      protectedLevel: form.protectedLevel,
      habitat: form.habitat.trim() || null,
      morphology: form.morphology.trim() || null,
      intro: form.intro.trim() || null,
      source: form.source.trim() || null,
      status: Number(form.status),
    }

    setSaving(true)
    try {
      if (isEdit) {
        await updateSpecies(speciesId, payload)
        toast.success('保存成功')
        navigate(`/species/${speciesId}`)
      } else {
        const newId = await createSpecies(payload)
        toast.success('创建成功')
        navigate(`/species/${newId}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft /> 返回
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isEdit ? '编辑物种' : '新增物种'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          物种是分类树第 7 层「种」，必须挂在一个「属」节点下
        </p>
      </div>

      <Card>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive sm:col-span-2">
                {error}
              </div>
            )}

            <div className="space-y-1.5 sm:col-span-2">
              <Label>
                所属分类（属）<span className="text-destructive">*</span>
              </Label>
              <select
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                value={form.taxonId}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, taxonId: event.target.value }))
                }
              >
                <option value="">请选择「属」级节点</option>
                {genera.map((genus) => (
                  <option key={genus.id} value={genus.id}>
                    {genus.path ?? genus.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>
                中文名 <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.cnName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, cnName: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                学名 <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.scientificName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, scientificName: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>别名</Label>
              <Input
                value={form.alias}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, alias: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>保护级别</Label>
              <select
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                value={form.protectedLevel}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, protectedLevel: event.target.value }))
                }
              >
                {PROTECTED_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>生境</Label>
              <Input
                value={form.habitat}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, habitat: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>形态特征</Label>
              <Textarea
                rows={3}
                value={form.morphology}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, morphology: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>简介</Label>
              <Textarea
                rows={4}
                value={form.intro}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, intro: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>资料来源</Label>
              <Input
                value={form.source}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, source: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>状态</Label>
              <div className="flex items-center gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="status"
                    checked={form.status === '1'}
                    onChange={() => setForm((prev) => ({ ...prev, status: '1' }))}
                  />
                  已发布
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="status"
                    checked={form.status === '0'}
                    onChange={() => setForm((prev) => ({ ...prev, status: '0' }))}
                  />
                  草稿
                </label>
                <span className="text-xs text-muted-foreground">
                  草稿不会出现在分类树的物种列表和统计里
                </span>
              </div>
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? '保存中…' : '保存'}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                取消
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
