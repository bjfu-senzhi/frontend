import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, Leaf, Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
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
import { useAuth } from '@/stores/authStore'
import { validateUsername } from '@/utils/validation'

const AUTH_ROUTE_PATHS = new Set([
  '/login',
  '/register',
  '/register/profile',
  '/reset-password',
  '/m/login',
  '/m/register',
  '/m/register/profile',
  '/m/reset-password',
])

function resolveRedirectTarget(
  rawFrom: string | undefined | null,
  rawQueryRedirect: string | null,
): string | null {
  const candidate = rawFrom || rawQueryRedirect
  if (!candidate || !candidate.startsWith('/')) return null
  const pathname = candidate.split('?')[0]
  if (AUTH_ROUTE_PATHS.has(pathname)) return null
  return candidate
}

export function LoginPage({ mobile = false }: { mobile?: boolean }) {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const prefix = mobile ? '/m' : ''
  const stateFrom = (location.state as { from?: string } | null)?.from
  const redirectTarget = resolveRedirectTarget(
    stateFrom,
    searchParams.get('redirect'),
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const usernameError = validateUsername(username)
    if (usernameError) {
      setErrorMessage(usernameError)
      return
    }
    if (!password) {
      setErrorMessage('请输入登录密码')
      return
    }

    setErrorMessage(null)
    setSubmitting(true)
    try {
      const loggedIn = await login({
        username: username.trim(),
        password,
      })
      toast.success(`欢迎回来，${loggedIn.realName}`)

      if (redirectTarget) {
        navigate(redirectTarget, { replace: true })
        return
      }

      const isSuper =
        loggedIn.superAdmin || loggedIn.roles.includes('SUPER_ADMIN')
      if (isSuper) {
        navigate(`${prefix}/overview`, { replace: true })
      } else {
        navigate(mobile ? '/m' : '/', { replace: true })
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.code === 401) {
          setErrorMessage(error.message || '用户名或密码错误，请核对后重试')
        } else if (error.status === 403 || error.code === 403) {
          setErrorMessage(
            error.message || '该账号已被禁用或受限，请联系管理员处理',
          )
        } else {
          setErrorMessage(error.message || '登录失败，请稍后重试')
        }
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : '登录失败，请稍后重试',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={cn(
        'w-full',
        mobile ? 'py-2' : 'mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center py-8',
      )}
    >
      <Card className="w-full shadow-sm">
        <CardHeader className="space-y-1.5">
          <div className="mb-1 flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Leaf className="size-5" />
            </span>
            <div>
              <CardTitle className="text-lg font-bold">登录森知平台</CardTitle>
              <CardDescription className="text-xs">
                使用账号密码建立服务端安全会话
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {errorMessage ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="login-username">用户名</Label>
              <Input
                id="login-username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="4-64 位字母、数字或下划线"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">密码</Label>
                <Link
                  to={`${prefix}/reset-password`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  忘记密码？
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="请输入登录密码"
                disabled={submitting}
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogIn className="size-4" />
              )}
              <span>{submitting ? '登录中...' : '登录系统'}</span>
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-between text-xs text-muted-foreground">
          <span>还没有账号？</span>
          <Link
            to={`${prefix}/register`}
            className="font-medium text-primary hover:underline"
          >
            立即注册普通账号
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}
