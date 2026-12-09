import { Link, type RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { RequireRoles } from '@/routes/Guard'
import { ModulePlaceholder } from '@/routes/ModulePlaceholder'
import { fieldExecRoutes } from './fieldExec'

export const placeholderRoutes: RouteObject[] = [
  {
    element: <DesktopLayout />,
    children: [
      {
        path: '/species',
        element: (
          <ModulePlaceholder
            moduleCode="M2 · 生物分类与图鉴"
            branch="feature-species"
            title="七级生物分类树与物种图鉴"
            description="支持界门纲目科属种分类树检索、物种详情与个人收藏"
          />
        ),
      },
      {
        path: '/knowledge',
        element: (
          <ModulePlaceholder
            moduleCode="M3 · 知识图谱"
            branch="feature-kg-qa"
            title="物种知识图谱与关系网络"
            description="展示物种栖息地、保护等级与生态关系图谱"
          />
        ),
      },
      {
        path: '/qa',
        element: (
          <ModulePlaceholder
            moduleCode="M3 · 知道问答"
            branch="feature-kg-qa"
            title="知识溯源智能问答"
            description="基于图鉴与知识库进行可溯源问答，支持转接领域专家"
          />
        ),
      },
      {
        path: '/expert',
        element: (
          <ModulePlaceholder
            moduleCode="M6 · 专家问答与复核"
            branch="feature-expert"
            title="专家申请、疑难解答与识别复核"
            description="面向用户与领域专家的疑难提问与识别结果复核工作台"
          />
        ),
      },
      {
        path: '/field',
        element: (
          <div className="space-y-3">
            <ModulePlaceholder
              moduleCode="M7 / M8 · 野外作业协同"
              branch="feature-org-area-plan / feature-field-exec"
              title="野外调查计划、样方记录与数据导出"
              description="覆盖单位项目分区规划、WGS84 现场采集、架次验收与导出"
            />
            <div className="flex flex-wrap justify-center gap-3">
              <Link className="font-medium text-primary underline underline-offset-4" to="/field/orgs">
                单位与成员
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/field/projects">
                调查项目
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/field/areas">
                作业区边界
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/field/tasks">
                任务计划
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/field/export">
                野外成果验收与统计
              </Link>
            </div>
          </div>
        ),
      },
      ...fieldExecRoutes(),
      {
        path: '/overview',
        element: (
          <RequireRoles roles={['SUPER_ADMIN']}>
            <ModulePlaceholder
              moduleCode="M9 · 超管数据概览"
              branch="feature-overview-classic"
              title="超级管理员全局数据概览与审计"
              description="汇集平台全局运行指标、业务明细统计与操作审计日志"
            />
          </RequireRoles>
        ),
      },
    ],
  },
  {
    element: <MobileLayout />,
    children: [
      {
        path: '/m/species',
        element: (
          <ModulePlaceholder
            mobile
            moduleCode="M2 · 生物分类与图鉴"
            branch="feature-species"
            title="移动端物种图鉴"
            description="抽屉式七级分类树与物种卡片浏览"
          />
        ),
      },
      {
        path: '/m/knowledge',
        element: (
          <ModulePlaceholder
            mobile
            moduleCode="M3 · 知识图谱"
            branch="feature-kg-qa"
            title="移动端知识图谱"
            description="物种关系图谱与百科条目检索"
          />
        ),
      },
      {
        path: '/m/qa',
        element: (
          <ModulePlaceholder
            mobile
            moduleCode="M3 · 知道问答"
            branch="feature-kg-qa"
            title="移动端知道问答"
            description="知识溯源智能问答与专家转接"
          />
        ),
      },
      {
        path: '/m/expert',
        element: (
          <ModulePlaceholder
            mobile
            moduleCode="M6 · 专家问答"
            branch="feature-expert"
            title="移动端专家问答"
            description="专家申请、提问咨询与复核处理"
          />
        ),
      },
      {
        path: '/m/field',
        element: (
          <div className="space-y-3">
            <ModulePlaceholder
              mobile
              moduleCode="M7 / M8 · 野外作业"
              branch="feature-org-area-plan / feature-field-exec"
              title="移动端野外作业"
              description="现场定位采集、任务执行与数据上报"
            />
            <div className="flex flex-wrap justify-center gap-3">
              <Link className="font-medium text-primary underline underline-offset-4" to="/m/field/orgs">
                单位
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/m/field/projects">
                项目
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/m/field/areas">
                作业区
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/m/field/tasks">
                任务
              </Link>
              <Link className="font-medium text-primary underline underline-offset-4" to="/m/field/export">
                野外成果验收与统计
              </Link>
            </div>
          </div>
        ),
      },
      ...fieldExecRoutes(true),
      {
        path: '/m/overview',
        element: (
          <RequireRoles roles={['SUPER_ADMIN']} mobile>
            <ModulePlaceholder
              mobile
              moduleCode="M9 · 超管概览"
              branch="feature-overview-classic"
              title="移动端超管数据概览"
              description="全平台统计卡片与审计明细移动视图"
            />
          </RequireRoles>
        ),
      },
    ],
  },
]
