import type { ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  Building2,
  ClipboardList,
  FolderKanban,
  Leaf,
  MapPinned,
  ShieldCheck,
} from "lucide-react"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"

interface M7ShellProps {
  children: ReactNode
}

const desktopNav = [
  { label: "单位与成员", path: "/field/orgs", icon: Building2 },
  { label: "调查项目", path: "/field/projects", icon: FolderKanban },
  { label: "作业区边界", path: "/field/areas", icon: MapPinned },
  { label: "任务计划", path: "/field/tasks", icon: ClipboardList },
]

const mobileNav = [
  { label: "单位", path: "/m/field/orgs", icon: Building2 },
  { label: "项目", path: "/m/field/projects", icon: FolderKanban },
  { label: "区域", path: "/m/field/areas", icon: MapPinned },
  { label: "任务", path: "/m/field/tasks", icon: ClipboardList },
]

function isActive(currentPath: string, path: string) {
  return currentPath === path || currentPath.startsWith(`${path}/`)
}

export function M7Shell({ children }: M7ShellProps) {
  const navigate = useNavigate()
  const location = useLocation()
  // 当前地址以 /m/ 开头时使用移动端底部导航，否则使用桌面端顶部导航。
  const mobile = location.pathname.startsWith("/m/")
  const nav = mobile ? mobileNav : desktopNav

  if (mobile) {
    return (
      <div className="min-h-screen bg-[#f4f6ef] pb-20 text-foreground">
        <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-[#f4f6ef]/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center justify-between">
            <button
              className="flex items-center gap-2 text-left"
              onClick={() => navigate("/m/field/orgs")}
            >
              <span className="grid size-9 place-items-center rounded-2xl bg-emerald-800 text-white">
                <Leaf className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">森知野外作业</span>
                <span className="block text-[11px] text-muted-foreground">
                  单位 · 边界 · 任务分派
                </span>
              </span>
            </button>
            <Badge variant="outline" className="bg-white">
              M7
            </Badge>
          </div>
        </header>
        <main className="mx-auto max-w-xl px-4 py-5">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-50 border-t bg-white/95 px-3 py-2 backdrop-blur">
          <div className="mx-auto flex max-w-md justify-around">
            {nav.map((item) => {
              const Icon = item.icon
              const active = isActive(location.pathname, item.path)
              return (
                <button
                  key={item.path}
                  className={cn(
                    "flex min-w-14 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[11px]",
                    active ? "text-emerald-800" : "text-muted-foreground",
                  )}
                  onClick={() => navigate(item.path)}
                >
                  <Icon className={cn("size-5", active && "fill-emerald-100")} />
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
    <div className="min-h-screen bg-[#f4f6ef] text-foreground">
      <header className="border-b border-emerald-950/10 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-6">
          <button
            className="flex items-center gap-3"
            onClick={() => navigate("/field/orgs")}
          >
            <span className="grid size-10 place-items-center rounded-2xl bg-emerald-800 text-white shadow-sm">
              <Leaf className="size-5" />
            </span>
            <span className="text-left">
              <span className="block font-semibold tracking-tight">
                森知野外作业
              </span>
              <span className="block text-xs text-muted-foreground">
                单位项目 · 空间边界 · 任务发布
              </span>
            </span>
          </button>
          <nav className="flex flex-1 items-center gap-1">
            {nav.map((item) => {
              const Icon = item.icon
              const active = isActive(location.pathname, item.path)
              return (
                <button
                  key={item.path}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-emerald-50 text-emerald-900"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                  onClick={() => navigate(item.path)}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-emerald-700" />
            服务端单位隔离
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  )
}
