import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, KeyRound, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { getSecurityQuestion, resetPassword } from '@/api/auth'
import { ApiError } from '@/api/request'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { SecurityQuestionVO } from '@/types/auth'
import { validatePassword, validateUsername } from '@/utils/validation'

export function ResetPasswordPage({ mobile = false }: { mobile?: boolean }) {
  const navigate = useNavigate()
  const prefix = mobile ? '/m' : ''

  const [step, setStep] = useState<1 | 2>(1)
  const [username, setUsername] = useState('')
  const [questionInfo, setQuestionInfo] = useState<SecurityQuestionVO | null>(
    null,
  )
  const [securityAnswer, setSecurityAnswer] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleFetchQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const usernameErr = validateUsername(username)
    if (usernameErr) {
      setErrorMessage(usernameErr)
      return
    }

    setErrorMessage(null)
    setLoading(true)
    try {
      const data = await getSecurityQuestion(username.trim())
      setQuestionInfo(data)
      setStep(2)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 404 || error.code === 404) {
          setErrorMessage(error.message || '未找到该用户名对应的账号')
        } else if (error.status === 409 || error.code === 409) {
          setErrorMessage(
            error.message || '该账号暂未配置密保问题，请联系管理员协助重置',
          )
        } else {
          setErrorMessage(error.message || '获取密保问题失败')
        }
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : '获取密保问题失败',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!questionInfo) return

    if (!securityAnswer.trim()) {
      setErrorMessage('请输入密保答案')
      return
    }
    const pwdErr = validatePassword(newPassword)
    if (pwdErr) {
      setErrorMessage(pwdErr)
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('两次输入的新密码不一致')
      return
    }

    setErrorMessage(null)
    setLoading(true)
    try {
      await resetPassword({
        username: questionInfo.username,
        securityAnswer: securityAnswer.trim(),
        newPassword,
      })
      toast.success('密码已重置，请使用新密码登录')
      navigate(`${prefix}/login`, { replace: true })
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : '密保校验或重置密码失败',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={cn(
        'w-full',
        mobile
          ? 'py-2'
          : 'mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center py-8',
      )}
    >
      <Card className="w-full shadow-sm">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-lg font-bold">重置登录密码</CardTitle>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-primary">
              步骤 {step} / 2
            </span>
          </div>
          <CardDescription className="text-xs">
            {step === 1
              ? '输入用户名以获取预设的密保验证问题'
              : '回答密保问题并设置新的登录密码'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {errorMessage ? (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="size-4" />
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {step === 1 ? (
            <form
              onSubmit={(e) => void handleFetchQuestion(e)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="reset-username">用户名</Label>
                <Input
                  id="reset-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入需要重置密码的用户名"
                  disabled={loading}
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Search className="size-4" />
                )}
                <span>{loading ? '查询中...' : '下一步：获取密保问题'}</span>
              </Button>
            </form>
          ) : (
            <form
              onSubmit={(e) => void handleResetSubmit(e)}
              className="space-y-4"
            >
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <div className="text-[11px] text-muted-foreground">
                  账号：{questionInfo?.username} · 密保问题
                </div>
                <div className="mt-1 text-sm font-medium text-foreground">
                  {questionInfo?.securityQuestion}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-answer">密保答案</Label>
                <Input
                  id="reset-answer"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  placeholder="请输入密保答案"
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-new-pwd">新密码</Label>
                <Input
                  id="reset-new-pwd"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="8-64位，同时包含字母和数字"
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-confirm-pwd">确认新密码</Label>
                <Input
                  id="reset-confirm-pwd"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="请再次输入新密码"
                  disabled={loading}
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setStep(1)
                    setErrorMessage(null)
                    setSecurityAnswer('')
                    setNewPassword('')
                    setConfirmPassword('')
                  }}
                  disabled={loading}
                  className="sm:w-32"
                >
                  <ArrowLeft className="size-4" />
                  <span>上一步</span>
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <KeyRound className="size-4" />
                  )}
                  <span>{loading ? '重置中...' : '确认重置密码'}</span>
                </Button>
              </div>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-between text-xs text-muted-foreground">
          <span>想起密码了？</span>
          <Link
            to={`${prefix}/login`}
            className="font-medium text-primary hover:underline"
          >
            返回登录
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}
