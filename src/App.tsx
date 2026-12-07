import { useEffect, useState, type ReactNode } from 'react'
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { getUnreadCount } from '@/api/communityNotify'
import { AppShell } from '@/layouts/AppShell'
import { CommunityPage } from '@/pages/community/CommunityPage'
import { MyPostsPage } from '@/pages/community/MyPostsPage'
import { PostDetailPage } from '@/pages/community/PostDetailPage'
import { ReportsPage } from '@/pages/community/ReportsPage'
import { ReviewPage } from '@/pages/community/ReviewPage'
import { NotificationsPage } from '@/pages/notification/NotificationsPage'

function PageShell({
  children,
  mobile,
  unreadCount,
}: {
  children: ReactNode
  mobile: boolean
  unreadCount: number
}) {
  const location = useLocation()
  return (
    <AppShell
      currentPath={location.pathname}
      mobile={mobile}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  )
}

function PostDetailRoute({ mobile }: { mobile: boolean }) {
  const { id } = useParams()
  return <PostDetailPage postId={Number(id)} mobile={mobile} />
}

function AppRoutes() {
  const location = useLocation()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true
    const refreshUnread = () => {
      getUnreadCount()
        .then((data) => {
          if (active) setUnreadCount(data.count)
        })
        .catch(() => {
          if (active) setUnreadCount(0)
        })
    }
    refreshUnread()
    window.addEventListener('notifications:changed', refreshUnread)
    return () => {
      active = false
      window.removeEventListener('notifications:changed', refreshUnread)
    }
  }, [location.pathname])

  return (
    <Routes>
      <Route
        path="/community"
        element={
          <PageShell mobile={false} unreadCount={unreadCount}>
            <CommunityPage />
          </PageShell>
        }
      />
      <Route
        path="/community/:id"
        element={
          <PageShell mobile={false} unreadCount={unreadCount}>
            <PostDetailRoute mobile={false} />
          </PageShell>
        }
      />
      <Route
        path="/community/mine"
        element={
          <PageShell mobile={false} unreadCount={unreadCount}>
            <MyPostsPage />
          </PageShell>
        }
      />
      <Route
        path="/community/admin/reviews"
        element={
          <PageShell mobile={false} unreadCount={unreadCount}>
            <ReviewPage />
          </PageShell>
        }
      />
      <Route
        path="/community/admin/reports"
        element={
          <PageShell mobile={false} unreadCount={unreadCount}>
            <ReportsPage />
          </PageShell>
        }
      />
      <Route
        path="/notifications"
        element={
          <PageShell mobile={false} unreadCount={unreadCount}>
            <NotificationsPage />
          </PageShell>
        }
      />
      <Route
        path="/m/community"
        element={
          <PageShell mobile unreadCount={unreadCount}>
            <CommunityPage mobile />
          </PageShell>
        }
      />
      <Route
        path="/m/community/:id"
        element={
          <PageShell mobile unreadCount={unreadCount}>
            <PostDetailRoute mobile />
          </PageShell>
        }
      />
      <Route
        path="/m/community/mine"
        element={
          <PageShell mobile unreadCount={unreadCount}>
            <MyPostsPage mobile />
          </PageShell>
        }
      />
      <Route
        path="/m/community/admin/reviews"
        element={
          <PageShell mobile unreadCount={unreadCount}>
            <ReviewPage mobile />
          </PageShell>
        }
      />
      <Route
        path="/m/community/admin/reports"
        element={
          <PageShell mobile unreadCount={unreadCount}>
            <ReportsPage />
          </PageShell>
        }
      />
      <Route
        path="/m/notifications"
        element={
          <PageShell mobile unreadCount={unreadCount}>
            <NotificationsPage mobile />
          </PageShell>
        }
      />
      <Route path="*" element={<Navigate to="/community" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <HashRouter>
      <TooltipProvider>
        <AppRoutes />
        <Toaster position="top-center" />
      </TooltipProvider>
    </HashRouter>
  )
}

export default App
