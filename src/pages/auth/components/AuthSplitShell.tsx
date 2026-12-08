import type { ReactNode } from 'react'
import {
  BookOpen,
  Check,
  Leaf,
  Mail,
  Phone,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface AuthSplitPreview {
  realName: string
  username: string
  email?: string
  phone?: string
  hasSecurityQuestion?: boolean
}

interface AuthSplitShellProps {
  mobile?: boolean
  step: 1 | 2
  completed?: boolean
  preview?: AuthSplitPreview
  children: ReactNode
}

const STEPS = [
  {
    number: 1 as const,
    title: '创建基础账号',
    desc: '设置用户名、姓名与安全密码',
  },
  {
    number: 2 as const,
    title: '完善个人资料',
    desc: '选填联系方式与找回密保',
  },
]

const HIGHLIGHTS = [
  {
    icon: ScanSearch,
    title: '多模态物种辨识',
    desc: '支持影像识图与动物鸣声音频辨识',
  },
  {
    icon: BookOpen,
    title: '七级分类图鉴库',
    desc: '涵盖界门纲目科属种检索与知识图谱',
  },
  {
    icon: ShieldCheck,
    title: '专家复核与协同',
    desc: '科研级标注流程与野外调查数据流转',
  },
]

export function AuthSplitShell({
  mobile = false,
  step,
  completed = false,
  preview,
  children,
}: AuthSplitShellProps) {
  const displayName = preview?.realName.trim() || '未命名探索者'
  const displayUsername = preview?.username.trim() || 'new_explorer'
  const avatarInitial = displayName.slice(0, 1)

  return (
    <div
      className={cn(
        'w-full',
        mobile ? 'py-1' : 'mx-auto w-full max-w-5xl py-4 lg:py-8',
      )}
    >
      <div
        className={cn(
          'grid overflow-hidden rounded-2xl border border-border bg-card shadow-sm',
          !mobile && 'lg:grid-cols-12',
        )}
      >
        {!mobile ? (
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1B4D3E] via-[#174235] to-[#0F2C23] p-8 text-white lg:col-span-5 lg:flex">
            <svg
              aria-hidden="true"
              viewBox="0 0 400 600"
              fill="none"
              className="pointer-events-none absolute inset-0 size-full opacity-20"
              preserveAspectRatio="xMidYMid slice"
            >
              <path
                d="M-40 90 C 80 30, 200 160, 360 80 C 420 50, 450 90, 470 110"
                stroke="#A7D7C5"
                strokeWidth="1.2"
              />
              <path
                d="M-50 150 C 90 95, 220 220, 390 135 C 440 110, 465 140, 480 165"
                stroke="#A7D7C5"
                strokeWidth="1"
              />
              <path
                d="M-30 220 C 110 175, 210 290, 410 205"
                stroke="#E6F0EC"
                strokeWidth="0.9"
              />
              <path
                d="M-40 420 C 70 350, 230 480, 430 380"
                stroke="#A7D7C5"
                strokeWidth="1.2"
              />
              <path
                d="M-20 490 C 110 425, 240 545, 440 455"
                stroke="#E6F0EC"
                strokeWidth="1"
              />
              <circle
                cx="330"
                cy="95"
                r="76"
                stroke="#A7D7C5"
                strokeWidth="0.8"
                strokeDasharray="4 6"
              />
              <circle
                cx="50"
                cy="520"
                r="92"
                stroke="#A7D7C5"
                strokeWidth="0.8"
                strokeDasharray="3 5"
              />
            </svg>

            <div className="relative z-10 space-y-7">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-xs">
                  <Leaf className="size-5 text-white" />
                </span>
                <div>
                  <div className="text-base font-bold tracking-tight">
                    森知平台
                  </div>
                  <div className="text-xs text-emerald-100/80">
                    野生动植物识别与知识服务
                  </div>
                </div>
              </div>

              <nav aria-label="注册进度">
                <ol className="space-y-3">
                  {STEPS.map((item) => {
                    const isDone = completed || step > item.number
                    const isCurrent = !completed && step === item.number
                    return (
                      <li
                        key={item.number}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={cn(
                          'flex items-start gap-3 rounded-xl px-3.5 py-2.5 transition-colors',
                          isCurrent
                            ? 'bg-white/12 ring-1 ring-white/20'
                            : 'opacity-80',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                            isDone
                              ? 'bg-emerald-300 text-[#0F2C23]'
                              : isCurrent
                                ? 'bg-white text-[#1B4D3E]'
                                : 'border border-white/35 text-white/80',
                          )}
                        >
                          {isDone ? (
                            <Check className="size-3.5 stroke-[2.5]" />
                          ) : (
                            item.number
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold leading-tight">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-xs text-emerald-100/75">
                            {item.desc}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </nav>

              {step === 1 ? (
                <div className="space-y-4 pt-1">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">
                      开启自然探索与科研记录
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                      只需几步设置核心凭证，即可访问物种识别、分类图鉴、科普社区与个人工作台。
                    </p>
                  </div>
                  <ul className="space-y-3">
                    {HIGHLIGHTS.map((highlight) => {
                      const Icon = highlight.icon
                      return (
                        <li
                          key={highlight.title}
                          className="flex items-start gap-3"
                        >
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-200">
                            <Icon className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white">
                              {highlight.title}
                            </div>
                            <div className="text-[11px] leading-relaxed text-emerald-100/75">
                              {highlight.desc}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ) : (
                <div className="space-y-3.5 pt-1">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">
                      打造你的森知个人名片
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                      右侧信息均为选填项，可实时预览档案卡片，也能随时返回修改或跳过。
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-xs">
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-200/90 text-base font-bold text-[#0F2C23]">
                        {avatarInitial}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-bold text-white">
                            {displayName}
                          </span>
                          <Badge className="border-0 bg-white/20 text-[10px] font-medium text-white hover:bg-white/20">
                            普通用户
                          </Badge>
                        </div>
                        <div className="truncate text-xs text-emerald-100/80">
                          @{displayUsername}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 space-y-2 border-t border-white/15 pt-3 text-xs text-emerald-50/90">
                      <div className="flex items-center gap-2">
                        <Mail className="size-3.5 shrink-0 text-emerald-200" />
                        <span className="truncate">
                          {preview?.email?.trim() || '邮箱未填写（选填）'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="size-3.5 shrink-0 text-emerald-200" />
                        <span className="truncate">
                          {preview?.phone?.trim() || '联系电话未填写（选填）'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="size-3.5 shrink-0 text-emerald-200" />
                        <span className="truncate">
                          {preview?.hasSecurityQuestion
                            ? '已设置密码找回密保'
                            : '密保问题暂未配置（选填）'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="relative z-10 border-t border-white/15 pt-4 text-[11px] leading-relaxed text-emerald-100/75">
              公开注册默认授予普通用户权限，专家或管理员角色须由系统管理员审核分配。
            </p>
          </aside>
        ) : null}

        <div
          className={cn(
            'min-w-0',
            mobile ? 'p-4' : 'p-6 sm:p-8 lg:col-span-7 lg:p-10',
          )}
        >
          <div
            className={cn(
              'mb-5 space-y-2',
              !mobile && 'lg:hidden',
            )}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-primary">
                {completed
                  ? '注册已完成'
                  : `步骤 ${step} / 2 · ${STEPS[step - 1].title}`}
              </span>
              <span className="text-muted-foreground">
                {completed
                  ? '欢迎加入森知'
                  : step === 1
                    ? '核心账号信息'
                    : '个人资料（选填）'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2" aria-hidden="true">
              <div className="h-1.5 rounded-full bg-primary" />
              <div
                className={cn(
                  'h-1.5 rounded-full transition-colors',
                  step === 2 || completed ? 'bg-primary' : 'bg-muted',
                )}
              />
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  )
}
