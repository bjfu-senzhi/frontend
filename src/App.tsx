import { HashRouter } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { OrgAreaPlanRoutes } from '@/routes/modules/orgAreaPlan'

function App() {
  return (
    <HashRouter>
      <TooltipProvider>
        <OrgAreaPlanRoutes />
        <Toaster position="top-center" />
      </TooltipProvider>
    </HashRouter>
  )
}

export default App
