import { useEffect, useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Briefcase,
  Home,
  Images,
  Leaf,
  MessagesSquare,
  ScanSearch,
} from 'lucide-react'
import { getUnreadCount } from '@/api/communityNotify'
import { getApiFilePreviewUrl } from '@/api/request'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/authStore'

interface MobileTabItem {
  label: string
  path: string
  icon: typeof Home
  match: (pathname: string) => boolean
}

const MOBILE_TABS: MobileTabItem[] = [
  {
    label: '首页',
    path: '/m',
    icon: Home,
    match: (p) => p === '/m' || p === '/m/home',
  },
  {
    label: '图鉴',
    path: '/m/species',
    icon: BookOpen,
    match: (p) =>
      p.startsWith('/m/species') ||
      p.startsWith('/m/knowledge') ||
      p.startsWith('/m/qa'),
  },
  {
    label: '识别',
    path: '/m/identify',
    icon: ScanSearch,
    match: (p) => p.startsWith('/m/identify'),
  },
  {
    label: '样本',
    path: '/m/samples',
    icon: Images,
    match: (p) => p.startsWith('/m/samples'),
  },
  {
    label: '社区',
    path: '/m/community',
    icon: MessagesSquare,
    match: (p) => p === '/m/community' || p.startsWith('/m/community/'),
  },
  {
    label: '工作台',
    path: '/m/workspace',
    icon: Briefcase,
    match: (p) =>
      p.startsWith('/m/workspace') ||
      p.startsWith('/m/profile') ||
      p.startsWith('/m/admin') ||
      p.startsWith('/m/overview') ||
      p.startsWith('/m/notifications') ||
      p.startsWith('/m/expert') ||
      p.startsWith('/m/field'),
  },
]

const ROOT_TAB_PATHS = new Set([
  '/m',
  '/m/home',
  '/m/species',
  '/m/identify',
  '/m/samples',
  '/m/community',
  '/m/workspace',
])

const PAGE_TITLES: Array<[string, string]> = [
  ['/m/login', '登录森知'],
  ['/m/register/profile', '完善个人资料'],
  ['/m/register', '注册账号'],
  ['/m/reset-password', '找回密码'],
  ['/m/profile', '个人资料'],
  ['/m/admin/users', '账号与权限'],
  ['/m/community/mine', '我的分享'],
  ['/m/community/admin/reviews', '内容审核'],
  ['/m/community/admin/reports', '举报处理'],
  ['/m/community/', '帖子详情'],
  ['/m/notifications', '站内通知'],
  ['/m/identify/audio', '知音辨识'],
  ['/m/identify', '识图识别'],
  ['/m/samples', '样本中心'],
  ['/m/knowledge', '知识图谱'],
  ['/m/qa', '知道问答'],
  ['/m/expert', '专家问答'],
  ['/m/field', '野外作业'],
  ['/m/overview', '超管数据概览'],
]

function getSubpageTitle(pathname: string): string {
  const matched = PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix))
  return matched ? matched[1] : '森知平台'
}

export function MobileLayout({ children }: { children?: ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)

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

  const isRootTab = ROOT_TAB_PATHS.has(location.pathname)
  const avatarSrc = user?.avatarFileId
    ? getApiFilePreviewUrl(user.avatarFileId)
    : undefined
  const userInitial = (user?.realName || user?.username || '森').slice(0, 1)

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate('/m')
    }
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-background pb-20 text-foreground">
      <header className="sticky top-0 z-40 h-14 w-full border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full w-full max-w-md items-center justify-between gap-2 px-3.5">
          {isRootTab ? (
            <Link to="/m" className="flex min-w-0 items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Leaf className="size-4" />
              </span>
              <span className="truncate text-base font-bold tracking-tight text-primary">
                森知
              </span>
            </Link>
          ) : (
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleBack}
                aria-label="返回上一页"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted"
              >
                <ArrowLeft className="size-4" />
              </button>
              <span className="truncate text-sm font-semibold text-foreground">
                {getSubpageTitle(location.pathname)}
              </span>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="消息通知"
              onClick={() => navigate('/m/notifications')}
              className="relative flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Bell className="size-[18px]" />
              {displayUnreadCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold text-white">
                  {displayUnreadCount > 99 ? '99+' : displayUnreadCount}
                </span>
              ) : null}
            </button>

            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={() => navigate('/m/profile')}
                className="flex max-w-[120px] items-center gap-1.5 rounded-full bg-muted/80 py-1 pr-2.5 pl-1 transition-colors hover:bg-muted"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={user.realName}
                    className="size-5 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                    {userInitial}
                  </span>
                )}
                <span className="truncate text-xs font-medium text-foreground">
                  {user.realName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/m/login')}
                className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                登录
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md overflow-x-hidden px-3.5 py-3.5">
        {children ?? <Outlet />}
      </main>

      <nav
        aria-label="底部主导航"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex w-full max-w-md items-center justify-around px-1.5 py-1.5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon
            const active = tab.match(location.pathname)
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={cn(
                  'flex min-w-[56px] flex-col items-center justify-center rounded-lg px-2.5 py-1 text-[11px] transition-colors',
                  active
                    ? 'bg-secondary font-semibold text-primary'
                    : 'font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                )}
              >
                <Icon className="size-[18px]" />
                <span className="mt-0.5 leading-none">{tab.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
