import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import {
  getCurrentUser,
  login as apiLogin,
  logout as apiLogout,
} from '@/api/auth'
import type { AuthEventDetail } from '@/api/request'
import type { CurrentUserVO, LoginPayload } from '@/types/auth'

const PUBLIC_AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/register/profile',
  '/reset-password',
  '/m/login',
  '/m/register',
  '/m/register/profile',
  '/m/reset-password',
])

export interface AuthContextValue {
  user: CurrentUserVO | null
  loading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  isSuperAdmin: boolean
  hasRole: (role: string) => boolean
  hasAnyRole: (roles: string[]) => boolean
  login: (payload: LoginPayload) => Promise<CurrentUserVO>
  logout: () => Promise<void>
  refreshMe: () => Promise<CurrentUserVO | null>
  setUser: (user: CurrentUserVO | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function getCurrentHashPath(): string {
  if (typeof window === 'undefined') return '/'
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw) return '/'
  const queryIndex = raw.indexOf('?')
  return queryIndex >= 0 ? raw.slice(0, queryIndex) : raw
}

function getCurrentHashFull(): string {
  if (typeof window === 'undefined') return '/'
  return window.location.hash.replace(/^#/, '') || '/'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUserVO | null>(null)
  const [loading, setLoading] = useState(true)
  const lastUnauthorizedAtRef = useRef(0)

  const refreshMe = useCallback(async () => {
    try {
      const current = await getCurrentUser()
      setUser(current)
      return current
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((current) => {
        if (active) setUser(current)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = (event: Event) => {
      const customEvent = event as CustomEvent<AuthEventDetail>
      const message = customEvent.detail?.message || '登录已过期，请重新登录'
      setUser(null)

      const now = Date.now()
      if (now - lastUnauthorizedAtRef.current > 2000) {
        lastUnauthorizedAtRef.current = now
        toast.error(message)
      }

      const currentPath = getCurrentHashPath()
      if (!PUBLIC_AUTH_PATHS.has(currentPath)) {
        const isMobileRoute =
          currentPath === '/m' || currentPath.startsWith('/m/')
        const loginPath = isMobileRoute ? '/m/login' : '/login'
        const redirect = encodeURIComponent(getCurrentHashFull())
        window.location.hash = `#${loginPath}?redirect=${redirect}`
      }
    }

    const handleForbidden = (event: Event) => {
      const customEvent = event as CustomEvent<AuthEventDetail>
      toast.error(customEvent.detail?.message || '无权限执行该操作')
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized)
    window.addEventListener('auth:forbidden', handleForbidden)
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
      window.removeEventListener('auth:forbidden', handleForbidden)
    }
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const loggedIn = await apiLogin(payload)
    setUser(loggedIn)
    return loggedIn
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } finally {
      setUser(null)
    }
  }, [])

  const isAuthenticated = user !== null
  const isSuperAdmin = Boolean(
    user?.superAdmin || user?.roles?.includes('SUPER_ADMIN'),
  )
  const isAdmin = Boolean(isSuperAdmin || user?.roles?.includes('SYS_ADMIN'))

  const hasRole = useCallback(
    (role: string) => Boolean(user?.roles?.includes(role)),
    [user],
  )

  const hasAnyRole = useCallback(
    (roles: string[]) => roles.some((role) => Boolean(user?.roles?.includes(role))),
    [user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated,
      isAdmin,
      isSuperAdmin,
      hasRole,
      hasAnyRole,
      login,
      logout,
      refreshMe,
      setUser,
    }),
    [
      user,
      loading,
      isAuthenticated,
      isAdmin,
      isSuperAdmin,
      hasRole,
      hasAnyRole,
      login,
      logout,
      refreshMe,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内使用')
  }
  return context
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePermission() {
  const auth = useAuth()
  return useMemo(
    () => ({
      user: auth.user,
      isAuthenticated: auth.isAuthenticated,
      isAdmin: auth.isAdmin,
      isSuperAdmin: auth.isSuperAdmin,
      hasRole: auth.hasRole,
      hasAnyRole: auth.hasAnyRole,
      canManageOrg: auth.hasAnyRole(['SUPER_ADMIN', 'SYS_ADMIN', 'ORG_ADMIN']),
      canReviewCommunity: auth.hasAnyRole(['SUPER_ADMIN', 'SYS_ADMIN']),
      canReviewExpert: auth.hasAnyRole(['SUPER_ADMIN', 'SYS_ADMIN', 'EXPERT']),
    }),
    [auth],
  )
}
