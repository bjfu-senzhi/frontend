import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  AudioWaveform,
  BarChart3,
  Bird,
  BookOpen,
  Camera,
  ChevronRight,
  Compass,
  ScanSearch,
  Leaf,
  MessageSquareText,
  MessagesSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trees,
  Users,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/authStore'
import { ROLE_LABELS, type RoleCode } from '@/types/common'

interface SpeciesPreview {
  name: string
  latin: string
  taxonomy: string
  shortTaxonomy: string
  photos: number
  audios: number
  kind: 'plant' | 'bird' | 'conifer'
  accentClass: string
}

const RECOMMENDED_SPECIES: SpeciesPreview[] = [
  {
    name: '银杏',
    latin: 'Ginkgo biloba',
    taxonomy: '银杏纲 · 银杏科 · 银杏属',
    shortTaxonomy: '银杏纲 · 银杏科',
    photos: 14,
    audios: 0,
    kind: 'plant',
    accentClass: 'from-emerald-900/15 via-primary/10 to-amber-500/15',
  },
  {
    name: '苍鹭',
    latin: 'Ardea cinerea',
    taxonomy: '鸟纲 · 鹭科 · 鹭属',
    shortTaxonomy: '鸟纲 · 鹭科',
    photos: 12,
    audios: 5,
    kind: 'bird',
    accentClass: 'from-teal-900/15 via-secondary to-sky-500/10',
  },
  {
    name: '红松',
    latin: 'Pinus koraiensis',
    taxonomy: '松杉纲 · 松科 · 松属',
    shortTaxonomy: '松杉纲 · 松科',
    photos: 9,
    audios: 0,
    kind: 'conifer',
    accentClass: 'from-primary/20 via-emerald-800/10 to-secondary',
  },
]

const COMMUNITY_HIGHLIGHTS = [
  {
    title: '长白山北坡红松群落春季样方调查记录',
    meta: '陈默 · 2小时前 · 附 6 张高清样方影像',
    badge: '已发布',
  },
  {
    title: '湿地公园苍鹭繁殖期鸣声声纹采集分享',
    meta: '苏晴 · 昨天 · 音频时长 01:42',
    badge: '已发布',
  },
]

const EXPERT_HIGHLIGHTS = [
  {
    title: '如何区分幼龄红松与华山松的针叶束特征？',
    meta: '复核专家：周教授（植物分类学）',
    badge: '已答复',
  },
  {
    title: '无人机航拍计数中遮挡个体如何进行置信度校正？',
    meta: '复核专家：李研究员（生态遥感）',
    badge: '已答复',
  },
]

interface QuickEntry {
  label: string
  path: string
  icon: typeof BarChart3
}

function getRoleQuickEntries(
  roles: string[],
  superAdmin: boolean,
  prefix: string,
): QuickEntry[] {
  const entries: QuickEntry[] = []

  if (superAdmin || roles.includes('SUPER_ADMIN')) {
    entries.push({
      label: '超管数据概览',
      path: `${prefix}/overview`,
      icon: BarChart3,
    })
  }
  if (superAdmin || roles.includes('SUPER_ADMIN') || roles.includes('SYS_ADMIN')) {
    entries.push(
      { label: '账号与权限', path: `${prefix}/admin/users`, icon: Users },
      {
        label: '内容审核',
        path: `${prefix}/community/admin/reviews`,
        icon: ShieldCheck,
      },
    )
  }
  if (roles.includes('EXPERT')) {
    entries.push({
      label: '专家复核台',
      path: `${prefix}/expert`,
      icon: Stethoscope,
    })
  }
  if (roles.includes('FIELD_WORKER') || roles.includes('ORG_ADMIN')) {
    entries.push({
      label: '野外作业台',
      path: `${prefix}/field`,
      icon: Compass,
    })
  }
  entries.push(
    { label: '个人资料', path: `${prefix}/profile`, icon: Sparkles },
    { label: '我的分享', path: `${prefix}/community/mine`, icon: MessagesSquare },
  )
  return entries
}

function getDisplayRoleLabel(roles: string[], superAdmin: boolean): string {
  if (superAdmin || roles.includes('SUPER_ADMIN')) {
    return ROLE_LABELS.SUPER_ADMIN
  }
  const priority: RoleCode[] = [
    'SYS_ADMIN',
    'ORG_ADMIN',
    'EXPERT',
    'FIELD_WORKER',
    'USER',
  ]
  for (const code of priority) {
    if (roles.includes(code)) return ROLE_LABELS[code]
  }
  const first = roles[0] as RoleCode | undefined
  if (first && first in ROLE_LABELS) return ROLE_LABELS[first]
  return ROLE_LABELS.USER
}

function SpeciesVisual({ item }: { item: SpeciesPreview }) {
  const Icon =
    item.kind === 'bird' ? Bird : item.kind === 'conifer' ? Trees : Leaf
  return (
    <div
      className={cn(
        'relative flex min-h-40 flex-1 w-full items-center justify-center overflow-hidden bg-gradient-to-br',
        item.accentClass,
      )}
    >
      <div className="flex flex-col items-center gap-1.5 text-primary/80">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-card/85 shadow-sm ring-1 ring-border/70">
          <Icon className="size-7 text-primary" />
        </span>
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
          {item.latin}
        </span>
      </div>
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-card/90 px-2 py-0.5 text-[11px] font-medium text-foreground shadow-sm">
          <Camera className="size-3 text-primary" />
          {item.photos}
        </span>
        {item.audios > 0 ? (
          <span className="inline-flex items-center gap-1 rounded bg-card/90 px-2 py-0.5 text-[11px] font-medium text-foreground shadow-sm">
            <AudioWaveform className="size-3 text-primary" />
            {item.audios}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export function HomePage({ mobile = false }: { mobile?: boolean }) {
  const { user, isAuthenticated, isSuperAdmin } = useAuth()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')

  const prefix = mobile ? '/m' : ''
  const roleLabel = user
    ? getDisplayRoleLabel(user.roles, user.superAdmin || isSuperAdmin)
    : '游客模式'
  const quickEntries =
    isAuthenticated && user
      ? getRoleQuickEntries(
          user.roles,
          user.superAdmin || isSuperAdmin,
          prefix,
        )
      : []

  const coreEntries = [
    {
      title: '识图',
      desc: mobile ? '拍照/相册识别' : '动物/植物识别、个体比对与无人机计数',
      path: `${prefix}/identify`,
      icon: ScanSearch,
      tone: 'bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground',
    },
    {
      title: '知音',
      desc: mobile ? '音频上传辨识' : '鸟类与动物声纹上传试听及辨识',
      path: `${prefix}/identify/audio`,
      icon: AudioWaveform,
      tone: 'bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground',
    },
    {
      title: '知识',
      desc: mobile ? '分类树与图鉴' : '七级生物分类树、物种图鉴与关系图谱',
      path: `${prefix}/species`,
      icon: BookOpen,
      tone: 'bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground',
    },
    {
      title: '知道',
      desc: mobile ? '智能问答溯源' : '知识溯源智能问答与一键转接专家',
      path: `${prefix}/qa`,
      icon: MessageSquareText,
      tone: 'bg-tertiary/15 text-tertiary group-hover:bg-tertiary group-hover:text-white',
    },
  ]

  const handleMobileSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = keyword.trim()
    navigate(
      trimmed
        ? `/m/species?keyword=${encodeURIComponent(trimmed)}`
        : '/m/species',
    )
  }

  if (mobile) {
    return (
      <div className="w-full max-w-full space-y-4 overflow-x-hidden">
        <form onSubmit={handleMobileSearch} className="relative w-full">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索物种、分类或科普问答..."
            className="h-10 rounded-full bg-card pr-4 pl-10 text-sm shadow-xs"
            aria-label="搜索物种"
          />
        </form>

        <Card size="sm" className="border border-border bg-card shadow-xs">
          <CardContent className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  'size-2 shrink-0 rounded-full',
                  isAuthenticated ? 'bg-primary' : 'bg-tertiary',
                )}
              />
              <span className="truncate text-xs font-medium text-foreground">
                {isAuthenticated && user
                  ? `${user.realName} · ${roleLabel}`
                  : '游客浏览 · 公开示例与基础图鉴'}
              </span>
            </div>
            {isAuthenticated ? (
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <Link
                  to="/m/profile"
                  className="font-medium text-primary hover:underline"
                >
                  个人资料
                </Link>
                <span className="text-border">|</span>
                <Link
                  to="/m/workspace"
                  className="font-medium text-muted-foreground hover:text-primary"
                >
                  工作台
                </Link>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <Link
                  to="/m/login"
                  className="font-medium text-primary hover:underline"
                >
                  登录
                </Link>
                <span className="text-border">|</span>
                <Link
                  to="/m/register"
                  className="font-medium text-muted-foreground hover:text-primary"
                >
                  注册
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-border bg-card p-2.5 text-center">
            <div className="text-lg font-bold text-primary">36</div>
            <div className="text-[11px] text-muted-foreground">物种</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-2.5 text-center">
            <div className="text-lg font-bold text-primary">68</div>
            <div className="text-[11px] text-muted-foreground">样本</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-2.5 text-center">
            <div className="text-lg font-bold text-tertiary">4</div>
            <div className="text-[11px] text-muted-foreground">野外任务</div>
          </div>
        </div>

        <section aria-label="四核心功能入口" className="grid grid-cols-2 gap-2.5">
          {coreEntries.map((entry) => {
            const Icon = entry.icon
            return (
              <Link
                key={entry.title}
                to={entry.path}
                className="group flex flex-col items-start rounded-xl border border-border bg-card p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <span
                  className={cn(
                    'mb-2 flex size-9 items-center justify-center rounded-lg transition-colors',
                    entry.tone,
                  )}
                >
                  <Icon className="size-[18px]" />
                </span>
                <span className="text-sm font-bold text-foreground">
                  {entry.title}
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  {entry.desc}
                </span>
              </Link>
            )
          })}
        </section>

        {isAuthenticated && isSuperAdmin ? (
          <Link
            to="/m/overview"
            className="flex items-center justify-between rounded-xl border border-primary/30 bg-secondary/60 px-3.5 py-2.5 text-xs font-medium text-primary"
          >
            <span className="flex items-center gap-2">
              <BarChart3 className="size-4" />
              <span>进入超级管理员全局数据概览</span>
            </span>
            <ChevronRight className="size-4" />
          </Link>
        ) : null}

        <section aria-label="推荐物种" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">推荐物种</h2>
            <Link
              to="/m/species"
              className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
            >
              <span>全部图鉴</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <div className="space-y-2">
            {RECOMMENDED_SPECIES.map((item) => {
              const Icon =
                item.kind === 'bird'
                  ? Bird
                  : item.kind === 'conifer'
                    ? Trees
                    : Leaf
              return (
                <Link
                  key={item.name}
                  to={`/m/species?keyword=${encodeURIComponent(item.name)}`}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-muted/40"
                >
                  <div
                    className={cn(
                      'flex size-14 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br',
                      item.accentClass,
                    )}
                  >
                    <Icon className="size-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="text-sm font-bold text-foreground">
                        {item.name}
                      </span>
                      <span className="truncate text-xs italic text-muted-foreground">
                        {item.latin}
                      </span>
                    </div>
                    <div className="mt-1">
                      <span className="inline-block rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                        {item.shortTaxonomy}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      图 {item.photos}
                      {item.audios > 0 ? ` · 音 ${item.audios}` : ''}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        <section aria-label="社区与专家动态" className="space-y-2.5">
          <h2 className="text-sm font-bold text-foreground">社区与专家动态</h2>
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            <Link
              to="/m/community"
              className="flex items-center justify-between gap-2 p-3 transition-colors hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                <span className="truncate text-xs font-medium text-foreground">
                  {COMMUNITY_HIGHLIGHTS[0].title}
                </span>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
            <Link
              to="/m/expert"
              className="flex items-center justify-between gap-2 p-3 transition-colors hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full bg-tertiary" />
                <span className="truncate text-xs font-medium text-foreground">
                  {EXPERT_HIGHLIGHTS[0].title}
                </span>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-6 shadow-xs lg:p-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
              <span className="size-2 rounded-full bg-primary" />
              <span>科研级生物多样性智能服务门户</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
              森知野生动植物识别与知识服务平台
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground lg:text-base">
              识别 · 记录 · 专家复核 · 野外协同调查 —
              为科研人员与自然爱好者提供多模态物种辨识、七级分类图鉴与知识图谱服务。
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="button"
                size="lg"
                onClick={() => navigate('/identify')}
              >
                <Camera className="size-4" />
                <span>上传影像识图</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => navigate('/identify/audio')}
              >
                <AudioWaveform className="size-4" />
                <span>上传音频知音</span>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground">
                  平台运行概览
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
                  <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                  实时同步
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-border/80 bg-card p-3 text-center">
                  <div className="text-2xl font-bold text-primary">36</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    物种总数
                  </div>
                </div>
                <div className="rounded-lg border border-border/80 bg-card p-3 text-center">
                  <div className="text-2xl font-bold text-primary">68</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    样本总数
                  </div>
                </div>
                <div className="rounded-lg border border-border/80 bg-card p-3 text-center">
                  <div className="text-2xl font-bold text-tertiary">4</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    野外任务
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {isAuthenticated && user ? (
        <section
          aria-label="角色快捷工作台"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5"
        >
          <div className="flex items-center gap-2.5">
            <Badge variant="secondary">{roleLabel}</Badge>
            <span className="text-sm font-medium text-foreground">
              欢迎回来，{user.realName}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quickEntries.map((entry) => {
              const Icon = entry.icon
              return (
                <Button
                  key={entry.path}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(entry.path)}
                >
                  <Icon className="size-3.5 text-primary" />
                  <span>{entry.label}</span>
                </Button>
              )
            })}
          </div>
        </section>
      ) : null}

      <section aria-label="核心功能入口">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {coreEntries.map((entry) => {
            const Icon = entry.icon
            return (
              <Link
                key={entry.title}
                to={entry.path}
                className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <span
                    className={cn(
                      'flex size-10 items-center justify-center rounded-lg transition-colors',
                      entry.tone,
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    {entry.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {entry.desc}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-5 w-1 rounded-full bg-primary" />
              <h2 className="text-lg font-bold text-foreground">
                推荐物种图鉴
              </h2>
            </div>
            <Link
              to="/species"
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span>查看全部图鉴</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
            {RECOMMENDED_SPECIES.map((item) => (
              <Link
                key={item.name}
                to={`/species?keyword=${encodeURIComponent(item.name)}`}
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
              >
                <SpeciesVisual item={item} />
                <div className="flex shrink-0 flex-col justify-between gap-2.5 p-4">
                  <div>
                    <h3 className="text-base font-bold text-foreground group-hover:text-primary">
                      {item.name}
                    </h3>
                    <p className="text-xs italic text-muted-foreground">
                      {item.latin}
                    </p>
                  </div>
                  <div className="border-t border-border/60 pt-2">
                    <span className="inline-block rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      {item.taxonomy}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-1">
          <Card className="gap-3 py-4">
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessagesSquare className="size-4 text-primary" />
                  <h2 className="text-base font-bold text-foreground">
                    社区精选动态
                  </h2>
                </div>
                <Link
                  to="/community"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  更多
                </Link>
              </div>
              <div className="divide-y divide-border/70">
                {COMMUNITY_HIGHLIGHTS.map((item) => (
                  <Link
                    key={item.title}
                    to="/community"
                    className="group block py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="line-clamp-1 text-sm font-medium text-foreground group-hover:text-primary">
                        {item.title}
                      </span>
                      <Badge
                        variant="secondary"
                        className="shrink-0 text-[10px]"
                      >
                        {item.badge}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.meta}</p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="gap-3 py-4">
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Stethoscope className="size-4 text-tertiary" />
                  <h2 className="text-base font-bold text-foreground">
                    最新专家问答
                  </h2>
                </div>
                <Link
                  to="/expert"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  更多
                </Link>
              </div>
              <div className="divide-y divide-border/70">
                {EXPERT_HIGHLIGHTS.map((item) => (
                  <Link
                    key={item.title}
                    to="/expert"
                    className="group block py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="line-clamp-1 text-sm font-medium text-foreground group-hover:text-primary">
                        {item.title}
                      </span>
                      <Badge
                        variant="secondary"
                        className="shrink-0 text-[10px]"
                      >
                        {item.badge}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.meta}</p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
