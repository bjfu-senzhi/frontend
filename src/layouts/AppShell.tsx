import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  ClipboardCheck,
  Flag,
  Home,
  Leaf,
  PenLine,
  ShieldCheck,
} from 'lucide-react'
import { cn } from 'cn'
import { Badge } from '@/components/ui/badge'

interface AppShellProps {
  children: ReactNode
  currentPath: string
  mobile?: boolean
  unreadCount?: number
}

const desktopNav = [
  { label: '社区广场', path: '/community', icon: Home },
  { label: '我的分享', path: '/community/mine', icon: PenLine },
  { label: '内容审核', path: '/community/admin/reviews', icon: ClipboardCheck },
  { label: '举报处理', path: '/community/admin/reports', icon: Flag },
  { label: '通知中心', path: '/notifications', icon: Bell },
]

const mobileNav = [
  { label: '社区', path: '/m/community', icon: Home },
  { label: '我的', path: '/m/community/mine', icon: PenLine },
  { label: '通知', path: '/m/notifications', icon: Bell },
]

function isActive(currentPath: string, path: string) {
  if (path === '/community') {
    return currentPath === '/community' || currentPath === '/m/community'
  }
  return currentPath === path
}

export function AppShell({
  children,
  currentPath,
  mobile = false,
  unreadCount = 0,
}: AppShellProps) {
  const navigate = useNavigate()
  if (mobile) {
    return (
      <div className="min-h-screen bg-[#f6f7f2] pb-20 text-foreground">
        <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-[#f6f7f2]/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center justify-between">
            <button
              className="flex items-center gap-2 text-left"
              onClick={() => navigate('/m/community')}
            >
              <span className="grid size-9 place-items-center rounded-2xl bg-emerald-800 text-white">
                <Leaf className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">森知社区</span>
                <span className="block text-[11px] text-muted-foreground">
                  记录自然，分享发现
                </span>
              </span>
            </button>
            <button
              className="relative grid size-9 place-items-center rounded-full border bg-white"
              onClick={() => navigate('/m/notifications')}
              aria-label="通知中心"
            >
              <Bell className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-amber-500 px-1 text-[10px] leading-4 text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-xl px-4 py-5">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-50 border-t bg-white/95 px-6 py-2 backdrop-blur">
          <div className="mx-auto flex max-w-md justify-around">
            {mobileNav.map((item) => {
              const Icon = item.icon
              const active = isActive(currentPath, item.path)
              return (
                <button
                  key={item.path}
                  className={cn(
                    'flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-1 text-[11px]',
                    active ? 'text-emerald-800' : 'text-muted-foreground',
                  )}
                  onClick={() => navigate(item.path)}
                >
                  <Icon className={cn('size-5', active && 'fill-emerald-100')} />
                  {item.label}
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f6f1] text-foreground">
      <header className="border-b border-emerald-950/10 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-6">
          <button
            className="flex items-center gap-3"
            onClick={() => navigate('/community')}
          >
            <span className="grid size-10 place-items-center rounded-2xl bg-emerald-800 text-white shadow-sm">
              <Leaf className="size-5" />
            </span>
            <span className="text-left">
              <span className="block font-semibold tracking-tight">森知社区</span>
              <span className="block text-xs text-muted-foreground">
                社区交流 · 内容审核 · 站内通知
              </span>
            </span>
          </button>
          <nav className="flex flex-1 items-center gap-1">
            {desktopNav.map((item) => {
              const Icon = item.icon
              const active = isActive(currentPath, item.path)
              return (
                <button
                  key={item.path}
                  className={cn(
                    'relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                    active
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                  onClick={() => navigate(item.path)}
                >
                  <Icon className="size-4" />
                  {item.label}
                  {item.path === '/notifications' && unreadCount > 0 && (
                    <Badge className="h-4 min-w-4 bg-amber-500 px-1 text-[10px] text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Badge>
                  )}
                </button>
              )
            })}
          </nav>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-emerald-700" />
            服务端权限校验
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  )
}
