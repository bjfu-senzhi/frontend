import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Home, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/stores/authStore'
import { ROLE_LABELS, type RoleCode } from '@/types/common'

function AuthCheckingSkeleton({ mobile = false }: { mobile?: boolean }) {
  return (
    <div
      className={
        mobile ? 'space-y-3 py-4' : 'mx-auto max-w-3xl space-y-4 py-8'
      }
    >
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  )
}

export function RequireAuth({
  mobile = false,
  children,
}: {
  mobile?: boolean
  children?: ReactNode
}) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <AuthCheckingSkeleton mobile={mobile} />
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={mobile ? '/m/login' : '/login'}
        state={{ from: location.pathname + location.search }}
        replace
      />
    )
  }

  return <>{children ?? <Outlet />}</>
}

export function RequireRoles({
  roles,
  mobile = false,
  children,
}: {
  roles: RoleCode[]
  mobile?: boolean
  children?: ReactNode
}) {
  const { isAuthenticated, isSuperAdmin, loading, hasAnyRole } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (loading) {
    return <AuthCheckingSkeleton mobile={mobile} />
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={mobile ? '/m/login' : '/login'}
        state={{ from: location.pathname + location.search }}
        replace
      />
    )
  }

  const allowed =
    hasAnyRole(roles) || (roles.includes('SUPER_ADMIN') && isSuperAdmin)

  if (!allowed) {
    const roleText = roles
      .map((code) => ROLE_LABELS[code] ?? code)
      .join('、')

    return (
      <div className={mobile ? 'py-6' : 'mx-auto max-w-lg py-12'}>
        <Card>
          <CardHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <ShieldAlert className="size-6" />
            </div>
            <CardTitle>403 无权限访问</CardTitle>
            <CardDescription>
              当前账号无权访问该功能模块，需要以下角色之一：{roleText}。
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            如需申请更高权限，请联系系统管理员或超级管理员在账号管理中为您分配对应角色。
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => navigate(mobile ? '/m' : '/', { replace: true })}
            >
              <Home className="size-4" />
              <span>返回首页</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="size-4" />
              <span>返回上一页</span>
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return <>{children ?? <Outlet />}</>
}
