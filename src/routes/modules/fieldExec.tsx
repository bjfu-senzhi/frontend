import type { RouteObject } from 'react-router-dom'
import FieldExport from '@/pages/export/FieldExport'
import { AcceptanceRoute } from '@/pages/fieldexec/Acceptance'
import { RequireAuth } from '@/routes/Guard'

export function fieldExecRoutes(mobile = false): RouteObject[] {
  const prefix = mobile ? '/m/field' : '/field'
  return [
    {
      path: prefix + '/export',
      element: (
        <RequireAuth mobile={mobile}>
          <FieldExport mobile={mobile} />
        </RequireAuth>
      ),
    },
    {
      path: prefix + '/acceptance/:taskId',
      element: (
        <RequireAuth mobile={mobile}>
          <AcceptanceRoute mobile={mobile} />
        </RequireAuth>
      ),
    },
  ]
}
