import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AudioWaveform,
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Database,
  ExternalLink,
  Flag,
  Home,
  ScanSearch,
  KeyRound,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  MessagesSquare,
  Network,
  PenLine,
  Search,
  ShieldCheck,
  Stethoscope,
  User as UserIcon,
  UserPlus,
  Users,
} from 'lucide-react'
import { getUnreadCount } from '@/api/communityNotify'
import { getApiFilePreviewUrl } from '@/api/request'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/authStore'
import { ROLE_LABELS, type RoleCode } from '@/types/common'

interface NavItem {
  label: string
  path: string
  icon: typeof Home
  matchPaths?: string[]
  roles?: RoleCode[]
  badge?: (roles: string[], superAdmin: boolean) => string | undefined
}

const NAV_ITEMS: NavItem[] = [
  {
    label: '首页',
    path: '/',
    icon: Home,
    matchPaths: ['/', '/home'],
  },
  {
    label: '识图识别',
    path: '/identify',
    icon: ScanSearch,
    matchPaths: ['/identify'],
  },
  {
    label: '知音辨识',
    path: '/identify/audio',
    icon: AudioWaveform,
    matchPaths: ['/identify/audio'],
  },
  {
    label: '样本中心',
    path: '/samples',
    icon: Database,
    matchPaths: ['/samples'],
  },
  {
    label: '生物分类与图鉴',
    path: '/species',
    icon: BookOpen,
    matchPaths: ['/species'],
  },
  {
    label: '知识图谱',
    path: '/knowledge',
    icon: Network,
    matchPaths: ['/knowledge'],
  },
  {
    label: '知道问答',
    path: '/qa',
    icon: MessageSquareText,
    matchPaths: ['/qa'],
  },
  {
    label: '社区交流',
    path: '/community',
    icon: MessagesSquare,
    matchPaths: ['/community'],
  },
  {
    label: '专家问答',
    path: '/expert',
    icon: Stethoscope,
    matchPaths: ['/expert'],
    badge: (roles) => (roles.includes('EXPERT') ? '复核台' : undefined),
  },
  {
    label: '野外作业',
    path: '/field',
    icon: Compass,
    matchPaths: ['/field'],
    badge: (roles) =>
      roles.includes('FIELD_WORKER') || roles.includes('ORG_ADMIN')
        ? '工作台'
        : undefined,
  },
  {
    label: '账号与权限',
    path: '/admin/users',
    icon: Users,
    matchPaths: ['/admin/users'],
    roles: ['SUPER_ADMIN', 'SYS_ADMIN'],
    badge: () => '管理',
  },
  {
    label: '超管数据概览',
    path: '/overview',
    icon: BarChart3,
    matchPaths: ['/overview'],
    roles: ['SUPER_ADMIN'],
    badge: (_, superAdmin) => (superAdmin ? '全局' : undefined),
  },
]

function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.path === '/') {
    return pathname === '/' || pathname === '/home'
  }
  if (item.path === '/identify') {
    return pathname === '/identify'
  }
  return (
    pathname === item.path ||
    Boolean(item.matchPaths?.some((prefix) => pathname.startsWith(`${prefix}/`)))
  )
}

function getPrimaryRoleLabel(roles: string[], superAdmin: boolean): string {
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
    if (roles.includes(code)) {
      return ROLE_LABELS[code]
    }
  }
  const first = roles[0] as RoleCode | undefined
  if (first && first in ROLE_LABELS) {
    return ROLE_LABELS[first]
  }
  return first || ROLE_LABELS.USER
}

export function DesktopLayout({ children }: { children?: ReactNode }) {
  const {
    user,
    isAuthenticated,
    isAdmin,
    isSuperAdmin,
    hasAnyRole,
    logout,
  } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [searchKeyword, setSearchKeyword] = useState('')
  const [unreadCount, setUnreadCount] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    let active = true
    const fetchUnread = () => {
      getUnreadCount()
        .then((data) => {
          if (active) setUnreadCount(data.count)
        })
        .catch(() => {
          if (active) setUnreadCount(0)
        })
    }

    fetchUnread()
    window.addEventListener('notifications:changed', fetchUnread)
    return () => {
      active = false
      window.removeEventListener('notifications:changed', fetchUnread)
    }
  }, [isAuthenticated, location.pathname])

  const displayUnreadCount = isAuthenticated ? unreadCount : 0

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (!item.roles) return true
        if (!isAuthenticated) return false
        if (item.roles.includes('SUPER_ADMIN') && isSuperAdmin) return true
        return hasAnyRole(item.roles)
      }),
    [hasAnyRole, isAuthenticated, isSuperAdmin],
  )

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchKeyword.trim()
    navigate(
      trimmed
        ? `/species?keyword=${encodeURIComponent(trimmed)}`
        : '/species',
    )
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const userRoles = user?.roles ?? []
  const roleLabel = user
    ? getPrimaryRoleLabel(userRoles, user.superAdmin || isSuperAdmin)
    : ''
  const avatarSrc = user?.avatarFileId
    ? getApiFilePreviewUrl(user.avatarFileId)
    : undefined
  const userInitial = (user?.realName || user?.username || '森').slice(0, 1)

  const renderSidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between">
      <div className="flex flex-col gap-4 overflow-hidden">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 px-2 py-1.5"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Leaf className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-lg font-bold tracking-tight text-primary">
              森知平台
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              野生动植物识别与知识服务
            </div>
          </div>
        </Link>

        <nav
          aria-label="主导航"
          className="flex flex-1 flex-col gap-1 overflow-y-auto pr-1"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const active = isNavActive(location.pathname, item)
            const badgeText = isAuthenticated
              ? item.badge?.(userRoles, isSuperAdmin)
              : undefined

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                  active
                    ? 'rounded-l-none rounded-r-lg border-l-4 border-primary bg-secondary/70 font-semibold text-primary'
                    : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="size-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badgeText ? (
                  <Badge
                    variant="secondary"
                    className="h-4.5 px-1.5 text-[10px] font-medium"
                  >
                    {badgeText}
                  </Badge>
                ) : null}
              </Link>
            )
          })}

          {isAdmin ? (
            <div className="mt-2 space-y-1 border-t border-border/70 pt-2.5">
              <div className="px-3 text-[11px] font-medium text-muted-foreground">
                社区审核管理
              </div>
              <Link
                to="/community/admin/reviews"
                onClick={onNavigate}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-1.5 text-xs transition-colors',
                  location.pathname === '/community/admin/reviews'
                    ? 'bg-secondary/70 font-semibold text-primary'
                    : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <ClipboardCheck className="size-4 shrink-0" />
                <span>内容审核</span>
              </Link>
              <Link
                to="/community/admin/reports"
                onClick={onNavigate}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-1.5 text-xs transition-colors',
                  location.pathname === '/community/admin/reports'
                    ? 'bg-secondary/70 font-semibold text-primary'
                    : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Flag className="size-4 shrink-0" />
                <span>举报处理</span>
              </Link>
            </div>
          ) : null}
        </nav>
      </div>

      <div className="border-t border-border/70 pt-3">
        <a
          href="/classic/"
          className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-primary" />
            <span>传统考核入口</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/80">
            /classic/
            <ExternalLink className="size-3" />
          </span>
        </a>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed top-0 left-0 z-40 hidden h-screen w-64 flex-col border-r border-border bg-card p-4 md:flex">
        {renderSidebarBody()}
      </aside>

      <div className="flex min-h-screen flex-col md:ml-64">
        <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm md:px-6">
          <div className="flex flex-1 items-center gap-2.5 md:max-w-xl">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    aria-label="打开导航菜单"
                  />
                }
              >
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-4">
                <SheetHeader className="sr-only">
                  <SheetTitle>森知平台导航</SheetTitle>
                </SheetHeader>
                {renderSidebarBody(() => setMobileMenuOpen(false))}
              </SheetContent>
            </Sheet>

            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                placeholder="搜索物种中文名、学名、知识条目..."
                className="h-9 bg-muted/50 pr-3 pl-9 text-sm"
                aria-label="全局物种搜索"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="站内通知"
              className="relative"
              onClick={() => navigate('/notifications')}
            >
              <Bell className="size-5 text-muted-foreground" />
              {displayUnreadCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold text-white">
                  {displayUnreadCount > 99 ? '99+' : displayUnreadCount}
                </span>
              ) : null}
            </Button>

            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar size="default">
                    {avatarSrc ? (
                      <AvatarImage src={avatarSrc} alt={user.realName} />
                    ) : null}
                    <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                      {userInitial}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden items-center gap-2 sm:flex">
                    <span className="max-w-28 truncate text-sm font-semibold text-foreground">
                      {user.realName}
                    </span>
                    <Badge variant="secondary" className="text-[11px]">
                      {roleLabel}
                    </Badge>
                  </div>
                  <ChevronDown className="size-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <div className="text-xs font-semibold text-foreground">
                        {user.realName}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        @{user.username} · {roleLabel}
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <UserIcon className="size-4" />
                    <span>个人资料</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/profile?tab=password')}
                  >
                    <KeyRound className="size-4" />
                    <span>修改密码</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/community/mine')}>
                    <PenLine className="size-4" />
                    <span>我的社区分享</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => void handleLogout()}
                  >
                    <LogOut className="size-4" />
                    <span>退出系统</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/login')}
                >
                  <LogIn className="size-3.5" />
                  <span>登录</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate('/register')}
                >
                  <UserPlus className="size-3.5" />
                  <span>注册</span>
                </Button>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 md:p-6">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  )
}
