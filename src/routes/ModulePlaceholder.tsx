import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Construction, Home } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export interface PlaceholderSpec {
  moduleCode: string
  branch: string
  title: string
  description: string
  mobile?: boolean
}

export function ModulePlaceholder({
  moduleCode,
  branch,
  title,
  description,
  mobile = false,
}: PlaceholderSpec) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const keyword = searchParams.get('keyword')

  return (
    <div className={mobile ? 'py-2' : 'mx-auto max-w-2xl py-8'}>
      <Card className="shadow-xs">
        <CardHeader>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{moduleCode}</Badge>
            <Badge
              variant="outline"
              className="border-tertiary/40 bg-tertiary/10 text-tertiary"
            >
              功能开发中
            </Badge>
            <span className="text-xs text-muted-foreground">
              分支：{branch}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <Construction className="size-5" />
            </span>
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-muted-foreground">
          {keyword ? (
            <div className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-foreground">
              当前传入搜索关键词：<span className="font-semibold">{keyword}</span>
            </div>
          ) : null}
          <p>
            该模块路由与权限骨架已由 M1 基座预置就绪，后续将由对应业务模块团队接入完整接口与列表页面。
          </p>
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => navigate(mobile ? '/m' : '/')}>
            <Home className="size-4" />
            <span>返回首页</span>
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="size-4" />
            <span>返回上一页</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
