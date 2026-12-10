import { Navigate, type RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { FavoritesPage } from '@/pages/species/FavoritesPage'
import { RevisionListPage } from '@/pages/species/RevisionListPage'
import { SpeciesDetailPage } from '@/pages/species/SpeciesDetailPage'
import { SpeciesFormPage } from '@/pages/species/SpeciesFormPage'
import { SpeciesListPage } from '@/pages/species/SpeciesListPage'
import { TaxonTreePage } from '@/pages/species/TaxonTreePage'
import { RequireAuth, RequireRoles } from '@/routes/Guard'

/** 维护物种（新增/编辑）：超管、系统管理员、专家 */
const EDITOR_ROLES = ['SUPER_ADMIN', 'SYS_ADMIN', 'EXPERT'] as const
/** 修订审核：超管、系统管理员 */
const REVIEWER_ROLES = ['SUPER_ADMIN', 'SYS_ADMIN'] as const

export const speciesRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      { path: '/species', element: <SpeciesListPage /> },
      {
        path: '/species/new',
        element: (
          <RequireRoles roles={[...EDITOR_ROLES]}>
            <SpeciesFormPage />
          </RequireRoles>
        ),
      },
      { path: '/species/:id', element: <SpeciesDetailPage /> },
      {
        path: '/species/:id/edit',
        element: (
          <RequireRoles roles={[...EDITOR_ROLES]}>
            <SpeciesFormPage />
          </RequireRoles>
        ),
      },
      { path: '/tree', element: <TaxonTreePage /> },
      { path: '/admin/species', element: <Navigate to="/species" replace /> },
      { path: '/admin/taxa', element: <Navigate to="/tree" replace /> },
      {
        path: '/favorites',
        element: (
          <RequireAuth>
            <FavoritesPage />
          </RequireAuth>
        ),
      },
      {
        path: '/revisions',
        element: (
          <RequireRoles roles={[...REVIEWER_ROLES]}>
            <RevisionListPage />
          </RequireRoles>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      { path: '/m/species', element: <SpeciesListPage mobile /> },
      {
        path: '/m/species/new',
        element: (
          <RequireRoles roles={[...EDITOR_ROLES]} mobile>
            <SpeciesFormPage />
          </RequireRoles>
        ),
      },
      { path: '/m/species/:id', element: <SpeciesDetailPage /> },
      {
        path: '/m/species/:id/edit',
        element: (
          <RequireRoles roles={[...EDITOR_ROLES]} mobile>
            <SpeciesFormPage />
          </RequireRoles>
        ),
      },
      { path: '/m/tree', element: <TaxonTreePage /> },
      {
        path: '/m/favorites',
        element: (
          <RequireAuth mobile>
            <FavoritesPage />
          </RequireAuth>
        ),
      },
    ],
  },
]
