import { Navigate, useLocation, useRoutes } from 'react-router-dom'
import { authRoutes } from '@/routes/modules/auth'
import { communityNotifyRoutes } from '@/routes/modules/communityNotify'
import { expertRoutes } from '@/routes/modules/expert'
import { identifySampleRoutes } from '@/routes/modules/identifySample'
import { fieldExecDingqianRoutes } from '@/routes/modules/fieldExecDingqian'
import { kgQaRoutes } from '@/routes/modules/kgQa'
import { orgAreaPlanRoutes } from '@/routes/modules/orgAreaPlan'
import { speciesRoutes } from '@/routes/modules/species'
import { placeholderRoutes } from '@/routes/modules/placeholders'

function FallbackRedirect() {
  const location = useLocation()
  const isMobile =
    location.pathname === '/m' || location.pathname.startsWith('/m/')
  return <Navigate to={isMobile ? '/m' : '/'} replace />
}

export function AppRoutes() {
  return useRoutes([
    ...authRoutes,
    ...communityNotifyRoutes,
    ...expertRoutes,
    ...identifySampleRoutes,
    ...kgQaRoutes,
    ...fieldExecDingqianRoutes,
    ...orgAreaPlanRoutes,
    ...speciesRoutes,
    ...placeholderRoutes,
    { path: '*', element: <FallbackRedirect /> },
  ])
}
