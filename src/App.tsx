import { HashRouter } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { OrgAreaPlanRoutes } from '@/routes/modules/orgAreaPlan'

function App() {
  return (
    // HashRouter 负责切换 /field/** 和 /m/field/** 页面。
    <HashRouter>
      <TooltipProvider>
        <OrgAreaPlanRoutes />
        {/* Toaster 统一显示成功、失败等提示。 */}
        <Toaster position="top-center" />
      </TooltipProvider>
    </HashRouter>
  )
}

export default App
