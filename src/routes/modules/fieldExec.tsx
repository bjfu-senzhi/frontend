import { useSyncExternalStore } from 'react'
import FieldExport from '@/pages/export/FieldExport'
import Acceptance from '@/pages/fieldexec/Acceptance'

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}
export function FieldRoutes({ fallback }: {fallback: React.ReactNode}) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.split('?')[0])
  const mobile = hash.startsWith('#/m/')
  if (/^#\/(m\/)?field\/export\/?$/.test(hash)) return <FieldExport mobile={mobile}/>
  const match = hash.match(/^#\/(?:m\/)?field\/acceptance\/(\d+)\/?$/)
  if (match) return <Acceptance key={match[1]} taskId={match[1]} mobile={mobile}/>
  return fallback
}
