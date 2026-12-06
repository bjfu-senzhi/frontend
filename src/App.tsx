import { FieldRoutes } from '@/routes/modules/fieldExec'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

function App() {
  return (
    <FieldRoutes fallback={<TooltipProvider>
      <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>森知野生动植物识别与知识服务平台</CardTitle>
              <Badge variant="secondary">shadcn/ui 已就绪</Badge>
            </div>
            <CardDescription>
              Tailwind CSS v4 与 20 个基础 UI 组件已安装完成，可按 M1–M9 模块目录开展开发。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <a className="underline" href="#/field/export">野外成果验收与统计</a>
            <Button
              onClick={() =>
                toast.success('森知前端基座组件就绪', {
                  description: '已加载 Tailwind CSS v4 + shadcn/ui 基础组件',
                })
              }
            >
              测试提示组件
            </Button>
            <Badge variant="outline">桌面端 / &amp; 移动端 /m/</Badge>
          </CardContent>
        </Card>
      </main>
      <Toaster />
    </TooltipProvider>} />
  )
}

export default App
