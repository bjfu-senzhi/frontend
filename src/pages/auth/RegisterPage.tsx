import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { register } from '@/api/auth'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { AuthSplitShell } from '@/pages/auth/components/AuthSplitShell'
import {
  clearRegisterDraft,
  getRegisterDraft,
  saveRegisterDraft,
} from '@/pages/auth/registerDraft'
import { useAuth } from '@/stores/authStore'
import { validatePassword, validateUsername } from '@/utils/validation'

type AccountField = 'username' | 'realName' | 'password' | 'confirmPassword'
type FieldErrors = Partial<Record<AccountField, string>>
type TouchedFields = Partial<Record<AccountField, boolean>>

function getPasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3
  label: string
  hasLength: boolean
  hasLetterAndDigit: boolean
} {
  const hasLength = password.length >= 8 && password.length <= 64
  const hasLetterAndDigit =
    /[a-zA-Z]/.test(password) && /\d/.test(password)

  if (!password) {
    return { score: 0, label: '未输入', hasLength, hasLetterAndDigit }
  }
  if (!hasLength || !hasLetterAndDigit) {
    return { score: 1, label: '弱', hasLength, hasLetterAndDigit }
  }
  const hasExtraVariety =
    password.length >= 12 &&
    ((/[a-z]/.test(password) && /[A-Z]/.test(password)) ||
      /[^a-zA-Z0-9]/.test(password))
  if (hasExtraVariety) {
    return { score: 3, label: '强', hasLength, hasLetterAndDigit }
  }
  return { score: 2, label: '中', hasLength, hasLetterAndDigit }
}

export function RegisterPage({ mobile = false }: { mobile?: boolean }) {
  const navigate = useNavigate()
  const { login } = useAuth()
  const prefix = mobile ? '/m' : ''

  const initialDraft = getRegisterDraft()

  const [username, setUsername] = useState(initialDraft?.username ?? '')
  const [realName, setRealName] = useState(initialDraft?.realName ?? '')
  const [password, setPassword] = useState(initialDraft?.password ?? '')
  const [confirmPassword, setConfirmPassword] = useState(
    initialDraft?.confirmPassword ?? '',
  )

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [touched, setTouched] = useState<TouchedFields>({})
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittingDirect, setSubmittingDirect] = useState(false)

  const usernameRef = useRef<HTMLInputElement>(null)
  const realNameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  const validateSingleField = (
    field: AccountField,
    values: {
      username: string
      realName: string
      password: string
      confirmPassword: string
    },
  ): string | undefined => {
    switch (field) {
      case 'username':
        return validateUsername(values.username) ?? undefined
      case 'realName': {
        const trimmed = values.realName.trim()
        if (!trimmed) return '请输入真实姓名或常用昵称'
        if (trimmed.length > 64) return '姓名长度不能超过 64 个字符'
        return undefined
      }
      case 'password':
        return validatePassword(values.password) ?? undefined
      case 'confirmPassword':
        if (!values.confirmPassword) return '请再次输入登录密码'
        if (values.confirmPassword !== values.password) {
          return '两次输入的密码不一致'
        }
        return undefined
    }
  }

  const handleFieldBlur = (field: AccountField) => {
    const values = { username, realName, password, confirmPassword }
    const hasValue = Boolean(values[field])
    if (!hasValue && !touched[field]) return
    setTouched((prev) => ({ ...prev, [field]: true }))
    const err = validateSingleField(field, values)
    setFieldErrors((prev) => ({ ...prev, [field]: err }))
  }

  const updateFieldValue = (field: AccountField, value: string) => {
    const nextValues = {
      username,
      realName,
      password,
      confirmPassword,
      [field]: value,
    }

    if (field === 'username') setUsername(value)
    if (field === 'realName') setRealName(value)
    if (field === 'password') setPassword(value)
    if (field === 'confirmPassword') setConfirmPassword(value)

    if (fieldErrors[field] || touched[field]) {
      const err = validateSingleField(field, nextValues)
      setFieldErrors((prev) => ({ ...prev, [field]: err }))
    }
    if (
      field === 'password' &&
      (fieldErrors.confirmPassword || touched.confirmPassword) &&
      nextValues.confirmPassword
    ) {
      const confirmErr = validateSingleField('confirmPassword', nextValues)
      setFieldErrors((prev) => ({ ...prev, confirmPassword: confirmErr }))
    }
    setSubmitError(null)
  }

  const validateAllAndFocus = (): boolean => {
    const values = { username, realName, password, confirmPassword }
    const orderedFields: Array<{
      key: AccountField
      ref: React.RefObject<HTMLInputElement | null>
    }> = [
      { key: 'username', ref: usernameRef },
      { key: 'realName', ref: realNameRef },
      { key: 'password', ref: passwordRef },
      { key: 'confirmPassword', ref: confirmRef },
    ]

    const nextErrors: FieldErrors = {}
    let firstInvalidRef: React.RefObject<HTMLInputElement | null> | null = null

    for (const item of orderedFields) {
      const err = validateSingleField(item.key, values)
      if (err) {
        nextErrors[item.key] = err
        if (!firstInvalidRef) {
          firstInvalidRef = item.ref
        }
      }
    }

    setTouched({
      username: true,
      realName: true,
      password: true,
      confirmPassword: true,
    })
    setFieldErrors(nextErrors)

    if (firstInvalidRef?.current) {
      firstInvalidRef.current.focus()
      return false
    }
    return true
  }

  const handleNextStep = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validateAllAndFocus()) return

    saveRegisterDraft({
      username: username.trim(),
      realName: realName.trim(),
      password,
      confirmPassword,
    })
    navigate(`${prefix}/register/profile`)
  }

  const handleSkipProfileAndRegister = async () => {
    if (!validateAllAndFocus()) return

    const trimmedUsername = username.trim()
    const trimmedRealName = realName.trim()

    setSubmitError(null)
    setSubmittingDirect(true)
    try {
      await register({
        username: trimmedUsername,
        password,
        realName: trimmedRealName,
      })
      clearRegisterDraft()

      try {
        await login({
          username: trimmedUsername,
          password,
        })
        toast.success('注册成功，已为您自动登录')
        navigate(mobile ? '/m' : '/', { replace: true })
      } catch {
        toast.success('注册成功，请使用新账号登录')
        navigate(`${prefix}/login`, { replace: true })
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : '注册失败，请检查填写内容',
      )
    } finally {
      setSubmittingDirect(false)
    }
  }

  const strength = getPasswordStrength(password)
  const strengthBarColors = [
    'bg-muted',
    'bg-destructive',
    'bg-tertiary',
    'bg-primary',
  ]

  return (
    <AuthSplitShell mobile={mobile} step={1}>
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            创建森知账号
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            先设置基础登录凭证，下一步可自愿补充联系方式与找回密保。
          </p>
        </div>

        <form
          noValidate
          aria-label="注册基础账号表单"
          onSubmit={handleNextStep}
          className="space-y-4"
        >
          {submitError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="reg-username">
              用户名 <span aria-hidden="true" className="text-destructive">*</span>
            </Label>
            <p id="reg-username-hint" className="text-xs text-muted-foreground">
              4–64 位，仅支持英文字母、数字与下划线
            </p>
            <Input
              ref={usernameRef}
              id="reg-username"
              name="username"
              required
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              value={username}
              onChange={(e) => updateFieldValue('username', e.target.value)}
              onBlur={() => handleFieldBlur('username')}
              placeholder="例如：forest_explorer"
              disabled={submittingDirect}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={
                fieldErrors.username
                  ? 'reg-username-hint reg-username-error'
                  : 'reg-username-hint'
              }
              className={cn(
                'h-11 text-base sm:h-10 sm:text-sm',
                fieldErrors.username && 'border-destructive focus-visible:ring-destructive/30',
              )}
            />
            {fieldErrors.username ? (
              <p
                id="reg-username-error"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{fieldErrors.username}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-realname">
              姓名 / 显示昵称 <span aria-hidden="true" className="text-destructive">*</span>
            </Label>
            <Input
              ref={realNameRef}
              id="reg-realname"
              name="realName"
              required
              autoComplete="name"
              enterKeyHint="next"
              value={realName}
              onChange={(e) => updateFieldValue('realName', e.target.value)}
              onBlur={() => handleFieldBlur('realName')}
              placeholder="用于个人主页与社区互动展示"
              disabled={submittingDirect}
              aria-invalid={Boolean(fieldErrors.realName)}
              aria-describedby={
                fieldErrors.realName ? 'reg-realname-error' : undefined
              }
              className={cn(
                'h-11 text-base sm:h-10 sm:text-sm',
                fieldErrors.realName && 'border-destructive focus-visible:ring-destructive/30',
              )}
            />
            {fieldErrors.realName ? (
              <p
                id="reg-realname-error"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{fieldErrors.realName}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">
              登录密码 <span aria-hidden="true" className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                ref={passwordRef}
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                enterKeyHint="next"
                value={password}
                onChange={(e) => updateFieldValue('password', e.target.value)}
                onBlur={() => handleFieldBlur('password')}
                placeholder="8–64 位，须同时包含字母和数字"
                disabled={submittingDirect}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password
                    ? 'reg-password-rules reg-password-error'
                    : 'reg-password-rules'
                }
                className={cn(
                  'h-11 pr-11 text-base sm:h-10 sm:text-sm',
                  fieldErrors.password && 'border-destructive focus-visible:ring-destructive/30',
                )}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? '隐藏登录密码' : '显示登录密码'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>

            <div id="reg-password-rules" className="space-y-2 pt-1">
              <div className="flex items-center gap-2.5">
                <div
                  role="progressbar"
                  aria-label="密码强度"
                  aria-valuemin={0}
                  aria-valuemax={3}
                  aria-valuenow={strength.score}
                  className="grid flex-1 grid-cols-3 gap-1.5"
                >
                  {[1, 2, 3].map((level) => (
                    <span
                      key={level}
                      className={cn(
                        'h-1.5 rounded-full transition-colors',
                        strength.score >= level
                          ? strengthBarColors[strength.score]
                          : 'bg-muted',
                      )}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  强度：{strength.label}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px]">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors',
                    strength.hasLength
                      ? 'bg-secondary font-medium text-primary'
                      : 'bg-muted/70 text-muted-foreground',
                  )}
                >
                  <Check className="size-3" />
                  <span>8–64 位字符</span>
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors',
                    strength.hasLetterAndDigit
                      ? 'bg-secondary font-medium text-primary'
                      : 'bg-muted/70 text-muted-foreground',
                  )}
                >
                  <Check className="size-3" />
                  <span>同时包含字母和数字</span>
                </span>
              </div>
            </div>

            {fieldErrors.password ? (
              <p
                id="reg-password-error"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{fieldErrors.password}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm">
              确认密码 <span aria-hidden="true" className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                ref={confirmRef}
                id="reg-confirm"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                required
                autoComplete="new-password"
                enterKeyHint="done"
                value={confirmPassword}
                onChange={(e) =>
                  updateFieldValue('confirmPassword', e.target.value)
                }
                onBlur={() => handleFieldBlur('confirmPassword')}
                placeholder="请再次输入登录密码"
                disabled={submittingDirect}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'reg-confirm-error' : undefined
                }
                className={cn(
                  'h-11 pr-11 text-base sm:h-10 sm:text-sm',
                  fieldErrors.confirmPassword && 'border-destructive focus-visible:ring-destructive/30',
                )}
              />
              <button
                type="button"
                aria-pressed={showConfirm}
                aria-label={showConfirm ? '隐藏确认密码' : '显示确认密码'}
                onClick={() => setShowConfirm((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showConfirm ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword ? (
              <p
                id="reg-confirm-error"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{fieldErrors.confirmPassword}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-2.5 pt-1">
            <Button
              type="submit"
              size="lg"
              className="h-11 w-full text-sm font-semibold"
              disabled={submittingDirect}
            >
              <span>下一步：完善个人资料（选填）</span>
              <ArrowRight className="size-4" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-xs text-muted-foreground hover:text-foreground"
              disabled={submittingDirect}
              onClick={() => void handleSkipProfileAndRegister()}
            >
              {submittingDirect ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5 text-primary" />
              )}
              <span>
                {submittingDirect
                  ? '正在创建账号...'
                  : '跳过资料填写，直接完成注册'}
              </span>
            </Button>
          </div>
        </form>

        <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
          <span>已有森知账号？</span>
          <Link
            to={`${prefix}/login`}
            className="font-semibold text-primary hover:underline"
          >
            返回登录
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  )
}
