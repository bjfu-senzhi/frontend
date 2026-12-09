import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  Loader2,
  ShieldCheck,
  UserCheck,
  UserCog,
} from 'lucide-react'
import { toast } from 'sonner'
import { register } from '@/api/auth'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { AuthSplitShell } from '@/pages/auth/components/AuthSplitShell'
import {
  clearRegisterDraft,
  getRegisterDraft,
  hasRequiredAccountDraft,
  saveRegisterDraft,
} from '@/pages/auth/registerDraft'
import { useAuth } from '@/stores/authStore'
import type { RegisterPayload } from '@/types/auth'

const PRESET_QUESTIONS = [
  '我就读的小学名称是？',
  '我最喜欢的野生动植物是？',
  '我印象最深的自然保护区是？',
  '我出生的城市是？',
] as const

type ProfileField = 'email' | 'phone' | 'securityQuestion' | 'securityAnswer'
type ProfileErrors = Partial<Record<ProfileField, string>>

interface RegisteredSummary {
  username: string
  realName: string
  email?: string
  phone?: string
  hasSecurityQuestion: boolean
}

export function RegisterProfilePage({
  mobile = false,
}: {
  mobile?: boolean
}) {
  const navigate = useNavigate()
  const { login } = useAuth()
  const prefix = mobile ? '/m' : ''

  const draft = getRegisterDraft()
  const hasDraft = hasRequiredAccountDraft(draft)

  const [email, setEmail] = useState(draft?.email ?? '')
  const [phone, setPhone] = useState(draft?.phone ?? '')
  const [securityQuestion, setSecurityQuestion] = useState(
    draft?.securityQuestion ?? '',
  )
  const [securityAnswer, setSecurityAnswer] = useState(
    draft?.securityAnswer ?? '',
  )
  const [showAnswer, setShowAnswer] = useState(false)

  const [fieldErrors, setFieldErrors] = useState<ProfileErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittingMode, setSubmittingMode] = useState<'full' | 'skip' | null>(
    null,
  )
  const [registeredAccount, setRegisteredAccount] =
    useState<RegisteredSummary | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const questionRef = useRef<HTMLInputElement>(null)
  const answerRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (hasDraft && !registeredAccount) {
      headingRef.current?.focus()
    }
  }, [hasDraft, registeredAccount])

  const syncDraft = (
    next: Partial<{
      email: string
      phone: string
      securityQuestion: string
      securityAnswer: string
    }>,
  ) => {
    saveRegisterDraft(next)
  }

  const validateFields = (): boolean => {
    const errors: ProfileErrors = {}
    let firstRef: React.RefObject<HTMLInputElement | null> | null = null

    const trimmedEmail = email.trim()
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = '请输入有效的电子邮箱地址（如 name@bjfu.edu.cn）'
      firstRef = emailRef
    }

    const trimmedPhone = phone.trim()
    if (trimmedPhone && !/^[0-9+\-\s]{6,20}$/.test(trimmedPhone)) {
      errors.phone = '请输入 6–20 位有效联系电话'
      if (!firstRef) firstRef = phoneRef
    }

    const trimmedQuestion = securityQuestion.trim()
    const trimmedAnswer = securityAnswer.trim()
    if (trimmedQuestion && !trimmedAnswer) {
      errors.securityAnswer = '已填写密保问题，请补充对应的密保答案'
      if (!firstRef) firstRef = answerRef
    } else if (!trimmedQuestion && trimmedAnswer) {
      errors.securityQuestion = '已填写密保答案，请点选或输入密保问题'
      if (!firstRef) firstRef = questionRef
    }

    setFieldErrors(errors)
    if (firstRef?.current) {
      firstRef.current.focus()
      return false
    }
    return true
  }

  const performRegistration = async (includeOptional: boolean) => {
    if (!draft || !hasRequiredAccountDraft(draft)) return

    const trimmedEmail = email.trim()
    const trimmedPhone = phone.trim()
    const trimmedQuestion = securityQuestion.trim()
    const trimmedAnswer = securityAnswer.trim()

    const payload: RegisterPayload = {
      username: draft.username.trim(),
      password: draft.password,
      realName: draft.realName.trim(),
    }

    if (includeOptional) {
      if (trimmedEmail) payload.email = trimmedEmail
      if (trimmedPhone) payload.phone = trimmedPhone
      if (trimmedQuestion && trimmedAnswer) {
        payload.securityQuestion = trimmedQuestion
        payload.securityAnswer = trimmedAnswer
      }
    }

    setSubmitError(null)
    setSubmittingMode(includeOptional ? 'full' : 'skip')
    try {
      await register(payload)
      const summary: RegisteredSummary = {
        username: payload.username,
        realName: payload.realName,
        email: payload.email,
        phone: payload.phone,
        hasSecurityQuestion: Boolean(payload.securityQuestion),
      }
      clearRegisterDraft()

      try {
        await login({
          username: payload.username,
          password: draft.password,
        })
        toast.success('注册成功，已为您自动登录')
        setRegisteredAccount(summary)
      } catch {
        toast.success('注册成功，请使用新账号登录')
        navigate(`${prefix}/login`, { replace: true })
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : '注册失败，请核对信息后重试',
      )
    } finally {
      setSubmittingMode(null)
    }
  }

  const handleSubmitFull = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validateFields()) return
    void performRegistration(true)
  }

  const handleBackToAccount = () => {
    syncDraft({ email, phone, securityQuestion, securityAnswer })
    navigate(`${prefix}/register`)
  }

  if (registeredAccount) {
    return (
      <AuthSplitShell
        mobile={mobile}
        step={2}
        completed
        preview={{
          realName: registeredAccount.realName,
          username: registeredAccount.username,
          email: registeredAccount.email,
          phone: registeredAccount.phone,
          hasSecurityQuestion: registeredAccount.hasSecurityQuestion,
        }}
      >
        <div className="space-y-6 py-2">
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <CheckCircle2 className="size-6" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  欢迎加入森知平台
                </h1>
                <Badge variant="secondary" className="text-xs text-primary">
                  已自动登录
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                您的基础账号已创建完成，当前已拥有普通用户权限，可立即探索图鉴与社区内容。
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-muted/35 p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
                {registeredAccount.realName.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-foreground">
                  {registeredAccount.realName}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  @{registeredAccount.username} · 普通用户
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground sm:grid-cols-2">
              <div className="truncate">
                邮箱：{registeredAccount.email || '未填写（可在个人中心补充）'}
              </div>
              <div className="truncate">
                电话：{registeredAccount.phone || '未填写（可在个人中心补充）'}
              </div>
              <div className="sm:col-span-2">
                安全密保：
                {registeredAccount.hasSecurityQuestion
                  ? '已设置找回密保'
                  : '未设置（当前暂未开启密保）'}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              size="lg"
              className="h-11 flex-1"
              onClick={() => navigate(mobile ? '/m' : '/', { replace: true })}
            >
              <Home className="size-4" />
              <span>进入森知首页</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11 flex-1"
              onClick={() => navigate(`${prefix}/profile`, { replace: true })}
            >
              <UserCog className="size-4" />
              <span>上传头像与管理资料</span>
            </Button>
          </div>
        </div>
      </AuthSplitShell>
    )
  }

  if (!hasDraft || !draft) {
    return (
      <AuthSplitShell mobile={mobile} step={2}>
        <div className="space-y-5 py-4 text-center sm:py-8">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <UserCheck className="size-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-foreground sm:text-xl">
              请先填写第一步账号信息
            </h1>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              为保障账号密码安全，注册草稿仅在当前会话内存中保留。请先设置用户名、姓名与密码后进入资料完善页。
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            onClick={() => navigate(`${prefix}/register`, { replace: true })}
          >
            <ArrowLeft className="size-4" />
            <span>返回填写基础账号</span>
          </Button>
        </div>
      </AuthSplitShell>
    )
  }

  const hasSecurityPair = Boolean(
    securityQuestion.trim() && securityAnswer.trim(),
  )
  const isSubmitting = submittingMode !== null

  return (
    <AuthSplitShell
      mobile={mobile}
      step={2}
      preview={{
        realName: draft.realName,
        username: draft.username,
        email,
        phone,
        hasSecurityQuestion: hasSecurityPair,
      }}
    >
      <div className="space-y-5">
        <div className="space-y-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-bold tracking-tight text-foreground outline-none sm:text-2xl"
          >
            完善个人资料（选填）
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            所有信息均为自愿选填；完善联系方式与密保可方便日后找回密码与接收通知。
          </p>
        </div>

        <div
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/35 p-3',
            !mobile && 'lg:hidden',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {draft.realName.trim().slice(0, 1) || '森'}
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-foreground">
                {draft.realName}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                @{draft.username}
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="shrink-0 text-[11px]">
            普通用户
          </Badge>
        </div>

        <form
          noValidate
          aria-label="完善个人资料与密保表单"
          onSubmit={handleSubmitFull}
          className="space-y-5"
        >
          {submitError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}

          <fieldset className="space-y-3.5 rounded-xl border border-border/80 bg-muted/20 p-4">
            <legend className="px-1.5 text-xs font-semibold text-foreground">
              联系方式（选填）
            </legend>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">电子邮箱（选填）</Label>
              <Input
                ref={emailRef}
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => {
                  const val = e.target.value
                  setEmail(val)
                  syncDraft({ email: val })
                  if (fieldErrors.email) {
                    const trimmed = val.trim()
                    const valid =
                      !trimmed || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
                    if (valid) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }))
                    }
                  }
                }}
                onBlur={() => {
                  const trimmed = email.trim()
                  if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      email: '请输入有效的电子邮箱地址（如 name@bjfu.edu.cn）',
                    }))
                  }
                }}
                placeholder="例如：name@bjfu.edu.cn"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? 'reg-email-error' : undefined
                }
                className={cn(
                  'h-11 bg-card text-base sm:h-10 sm:text-sm',
                  fieldErrors.email && 'border-destructive focus-visible:ring-destructive/30',
                )}
              />
              {fieldErrors.email ? (
                <p
                  id="reg-email-error"
                  className="flex items-center gap-1.5 text-xs font-medium text-destructive"
                >
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{fieldErrors.email}</span>
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">联系电话（选填）</Label>
              <Input
                ref={phoneRef}
                id="reg-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                value={phone}
                onChange={(e) => {
                  const val = e.target.value
                  setPhone(val)
                  syncDraft({ phone: val })
                  if (fieldErrors.phone) {
                    const trimmed = val.trim()
                    const valid = !trimmed || /^[0-9+\-\s]{6,20}$/.test(trimmed)
                    if (valid) {
                      setFieldErrors((prev) => ({ ...prev, phone: undefined }))
                    }
                  }
                }}
                onBlur={() => {
                  const trimmed = phone.trim()
                  if (trimmed && !/^[0-9+\-\s]{6,20}$/.test(trimmed)) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      phone: '请输入 6–20 位有效联系电话',
                    }))
                  }
                }}
                placeholder="例如：13800138000"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={
                  fieldErrors.phone ? 'reg-phone-error' : undefined
                }
                className={cn(
                  'h-11 bg-card text-base sm:h-10 sm:text-sm',
                  fieldErrors.phone && 'border-destructive focus-visible:ring-destructive/30',
                )}
              />
              {fieldErrors.phone ? (
                <p
                  id="reg-phone-error"
                  className="flex items-center gap-1.5 text-xs font-medium text-destructive"
                >
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{fieldErrors.phone}</span>
                </p>
              ) : null}
            </div>
          </fieldset>

          <fieldset className="space-y-3.5 rounded-xl border border-border/80 bg-muted/20 p-4">
            <legend className="flex items-center gap-1.5 px-1.5 text-xs font-semibold text-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              <span>账号找回密保（选填，推荐设置）</span>
            </legend>

            <div className="space-y-1.5">
              <div className="text-xs text-muted-foreground">
                快捷点选预设问题，或自定义填写（问题与答案须成对填写）
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_QUESTIONS.map((preset) => {
                  const selected = securityQuestion === preset
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setSecurityQuestion(preset)
                        syncDraft({ securityQuestion: preset })
                        setFieldErrors((prev) => ({
                          ...prev,
                          securityQuestion: undefined,
                        }))
                      }}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                        selected
                          ? 'border-primary bg-secondary font-medium text-primary'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      {preset}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-question">密保问题（选填）</Label>
              <Input
                ref={questionRef}
                id="reg-question"
                name="securityQuestion"
                enterKeyHint="next"
                value={securityQuestion}
                onChange={(e) => {
                  const val = e.target.value
                  setSecurityQuestion(val)
                  syncDraft({ securityQuestion: val })
                  if (fieldErrors.securityQuestion) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      securityQuestion: undefined,
                    }))
                  }
                }}
                placeholder="点选上方预设或自定义输入密保问题"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.securityQuestion)}
                aria-describedby={
                  fieldErrors.securityQuestion
                    ? 'reg-question-error'
                    : undefined
                }
                className={cn(
                  'h-11 bg-card text-base sm:h-10 sm:text-sm',
                  fieldErrors.securityQuestion &&
                    'border-destructive focus-visible:ring-destructive/30',
                )}
              />
              {fieldErrors.securityQuestion ? (
                <p
                  id="reg-question-error"
                  className="flex items-center gap-1.5 text-xs font-medium text-destructive"
                >
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{fieldErrors.securityQuestion}</span>
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-answer">密保答案（选填）</Label>
              <div className="relative">
                <Input
                  ref={answerRef}
                  id="reg-answer"
                  name="securityAnswer"
                  type={showAnswer ? 'text' : 'password'}
                  enterKeyHint="done"
                  value={securityAnswer}
                  onChange={(e) => {
                    const val = e.target.value
                    setSecurityAnswer(val)
                    syncDraft({ securityAnswer: val })
                    if (fieldErrors.securityAnswer) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        securityAnswer: undefined,
                      }))
                    }
                  }}
                  placeholder="用于忘记密码时验证身份"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.securityAnswer)}
                  aria-describedby={
                    fieldErrors.securityAnswer ? 'reg-answer-error' : undefined
                  }
                  className={cn(
                    'h-11 bg-card pr-11 text-base sm:h-10 sm:text-sm',
                    fieldErrors.securityAnswer &&
                      'border-destructive focus-visible:ring-destructive/30',
                  )}
                />
                <button
                  type="button"
                  aria-pressed={showAnswer}
                  aria-label={showAnswer ? '隐藏密保答案' : '显示密保答案'}
                  onClick={() => setShowAnswer((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showAnswer ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {fieldErrors.securityAnswer ? (
                <p
                  id="reg-answer-error"
                  className="flex items-center gap-1.5 text-xs font-medium text-destructive"
                >
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{fieldErrors.securityAnswer}</span>
                </p>
              ) : null}
            </div>
          </fieldset>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                className="h-10"
                disabled={isSubmitting}
                onClick={handleBackToAccount}
              >
                <ArrowLeft className="size-4" />
                <span>返回上一步</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-10 text-xs text-muted-foreground hover:text-foreground"
                disabled={isSubmitting}
                onClick={() => void performRegistration(false)}
              >
                {submittingMode === 'skip' ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : null}
                <span>
                  {submittingMode === 'skip'
                    ? '正在注册...'
                    : '跳过选填，直接注册'}
                </span>
              </Button>
            </div>

            <Button
              type="submit"
              size="lg"
              className="h-11 px-6 font-semibold sm:h-10"
              disabled={isSubmitting}
            >
              {submittingMode === 'full' ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <UserCheck className="size-4" />
              )}
              <span>
                {submittingMode === 'full' ? '提交注册中...' : '完成注册'}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </AuthSplitShell>
  )
}
