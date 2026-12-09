import { Link, useNavigate } from 'react-router-dom'
import {
  AudioWaveform,
  BarChart3,
  Bell,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Compass,
  ExternalLink,
  Flag,
  ScanSearch,
  KeyRound,
  LogIn,
  LogOut,
  MessageSquareText,
  Network,
  PenLine,
  ShieldCheck,
  Stethoscope,
  User as UserIcon,
  UserPlus,
  Users,
} from 'lucide-react'
import { getApiFilePreviewUrl } from '@/api/request'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/stores/authStore'
import { ROLE_LABELS, type RoleCode } from '@/types/common'

interface WorkspaceItem {
  label: string
  description: string
  path: string
  icon: typeof UserIcon
}

function resolvePrimaryRole(roles: string[], superAdmin: boolean): string {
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
  return first && first in ROLE_LABELS ? ROLE_LABELS[first] : ROLE_LABELS.USER
}

function SectionList({
  title,
  items,
}: {
  title: string
  items: WorkspaceItem[]
}) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground">
        {title}
      </h2>
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground">
                    {item.label}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {item.description}
                  </div>
                </div>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export function WorkspacePage() {
  const { user, isAuthenticated, isAdmin, isSuperAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/m/login', { replace: true })
  }

  const avatarSrc = user?.avatarFileId
    ? getApiFilePreviewUrl(user.avatarFileId)
    : undefined
  const userInitial = (user?.realName || user?.username || '森').slice(0, 1)

  const personalItems: WorkspaceItem[] = [
    {
      label: '个人资料与基本信息',
      description: '查看与编辑姓名、联系方式及头像',
      path: '/m/profile',
      icon: UserIcon,
    },
    {
      label: '修改登录密码',
      description: '更新密码并重新验证当前会话',
      path: '/m/profile?tab=password',
      icon: KeyRound,
    },
    {
      label: '我的社区分享',
      description: '管理草稿、待审与已发布动态',
      path: '/m/community/mine',
      icon: PenLine,
    },
    {
      label: '站内通知中心',
      description: '查看审核结果与系统通知消息',
      path: '/m/notifications',
      icon: Bell,
    },
  ]

  const serviceItems: WorkspaceItem[] = [
    {
      label: '智能识图',
      description: '拍照或上传图片识别动植物物种',
      path: '/m/identify',
      icon: ScanSearch,
    },
    {
      label: '知音辨识',
      description: '音频采集与鸟类声纹识别',
      path: '/m/identify/audio',
      icon: AudioWaveform,
    },
    {
      label: '生物分类与图鉴',
      description: '七级分类树与物种详情检索',
      path: '/m/species',
      icon: BookOpen,
    },
    {
      label: '知识图谱',
      description: '物种生态关系与关联检索',
      path: '/m/knowledge',
      icon: Network,
    },
    {
      label: '知道问答',
      description: '基于知识库溯源的智能问答',
      path: '/m/qa',
      icon: MessageSquareText,
    },
    {
      label: '专家问答与复核',
      description: '疑难物种提问与专家复核流程',
      path: '/m/expert',
      icon: Stethoscope,
    },
    {
      label: '野外作业协同',
      description: '单位、任务计划与现场观察记录',
      path: '/m/field',
      icon: Compass,
    },
  ]

  const adminItems: WorkspaceItem[] = [
    {
      label: '账号与权限管理',
      description: '账号检索、启停控制、角色授权与批删',
      path: '/m/admin/users',
      icon: Users,
    },
    {
      label: '社区内容审核',
      description: '待审内容通过、退回修改与下架处置',
      path: '/m/community/admin/reviews',
      icon: ClipboardCheck,
    },
    {
      label: '举报处理中心',
      description: '受理或驳回社区举报工单',
      path: '/m/community/admin/reports',
      icon: Flag,
    },
  ]

  return (
    <div className="w-full max-w-full space-y-4 overflow-x-hidden">
      <Card className="py-4">
        <CardContent>
          {isAuthenticated && user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar size="lg">
                  {avatarSrc ? (
                    <AvatarImage src={avatarSrc} alt={user.realName} />
                  ) : null}
                  <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-base font-bold text-foreground">
                      {user.realName}
                    </span>
                    <Badge variant="secondary" className="text-[11px]">
                      {resolvePrimaryRole(
                        user.roles,
                        user.superAdmin || isSuperAdmin,
                      )}
                    </Badge>
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    @{user.username}
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate('/m/profile')}
              >
                编辑
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <h1 className="text-base font-bold text-foreground">
                  欢迎来到森知工作台
                </h1>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  登录后可使用个人资料、站内通知、社区分享及对应角色工作台。
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  onClick={() => navigate('/m/login')}
                  className="w-full"
                >
                  <LogIn className="size-4" />
                  <span>立即登录</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/m/register')}
                  className="w-full"
                >
                  <UserPlus className="size-4" />
                  <span>注册账号</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {isSuperAdmin ? (
        <SectionList
          title="超级管理员专区"
          items={[
            {
              label: '超管数据概览',
              description: '平台全局统计指标与业务明细分析',
              path: '/m/overview',
              icon: BarChart3,
            },
          ]}
        />
      ) : null}

      {isAdmin ? <SectionList title="系统管理与审核" items={adminItems} /> : null}

      {isAuthenticated ? (
        <SectionList title="个人中心与消息" items={personalItems} />
      ) : null}

      <SectionList title="平台功能服务" items={serviceItems} />

      <section className="space-y-2">
        <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground">
          系统与会话
        </h2>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          <a
            href="/classic/"
            className="flex items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-muted/40"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <ShieldCheck className="size-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground">
                  传统考核入口
                </div>
                <div className="text-xs text-muted-foreground">
                  访问 Servlet / JSP + JDBC 传统模块（/classic/）
                </div>
              </div>
            </div>
            <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
          </a>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-destructive transition-colors hover:bg-destructive/5"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                  <LogOut className="size-4" />
                </span>
                <div>
                  <div className="text-sm font-medium">退出系统</div>
                  <div className="text-xs text-destructive/80">
                    销毁当前登录会话并返回登录页
                  </div>
                </div>
              </div>
              <ChevronRight className="size-4 shrink-0" />
            </button>
          ) : null}
        </div>
      </section>
    </div>
  )
}
