import { HashRouter } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppRoutes } from '@/routes'
import { AuthProvider } from '@/stores/authStore'

function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <TooltipProvider>
          <AppRoutes />
          <Toaster position="top-center" />
        </TooltipProvider>
      </AuthProvider>
    </HashRouter>
  )
}

export default App
