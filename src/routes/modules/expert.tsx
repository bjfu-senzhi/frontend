import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import { DesktopLayout } from '@/layouts/DesktopLayout'
import { MobileLayout } from '@/layouts/MobileLayout'
import { RequireAuth, RequireRoles } from '@/routes/Guard'
import { ApplicationDetail, ApplyPage } from '@/pages/expert/Applications'
import { MyQuestions, PublicQuestion, PublicQuestions, QuestionDetail, QuestionForm } from '@/pages/expert/Questions'
import { MyReviews, ReviewDetail, ReviewForm } from '@/pages/expert/Reviews'
import { Workspace } from '@/pages/expert/Workspace'

function expertLayout(mobile: boolean): RouteObject {
  const prefix = mobile ? '/m' : ''
  const page = (path: string, element: ReactNode): RouteObject => ({ path: prefix + path, element })
  const authenticated = (path: string, children: ReactNode) =>
    page(path, <RequireAuth mobile={mobile}>{children}</RequireAuth>)
  const specialist = (path: string, children: ReactNode) =>
    page(path, <RequireRoles mobile={mobile} roles={['EXPERT']}>{children}</RequireRoles>)
  const admin = (path: string, children: ReactNode) =>
    page(path, <RequireRoles mobile={mobile} roles={['SYS_ADMIN', 'SUPER_ADMIN']}>{children}</RequireRoles>)

  return { element: mobile ? <MobileLayout /> : <DesktopLayout />, children: [
    page('/expert', <PublicQuestions prefix={prefix} mobile={mobile} />),
    page('/expert/public/:id', <PublicQuestion prefix={prefix} />),
    authenticated('/expert/apply', <ApplyPage prefix={prefix} mobile={mobile} />),
    authenticated('/expert/apply/:id', <ApplicationDetail prefix={prefix} admin={false} />),
    authenticated('/expert/questions', <MyQuestions prefix={prefix} mobile={mobile} />),
    authenticated('/expert/questions/new', <QuestionForm prefix={prefix} />),
    authenticated('/expert/questions/transfer', <QuestionForm prefix={prefix} transfer />),
    authenticated('/expert/questions/:id', <QuestionDetail prefix={prefix} scope="mine" />),
    authenticated('/expert/verifications', <MyReviews prefix={prefix} mobile={mobile} />),
    authenticated('/expert/verifications/new', <ReviewForm prefix={prefix} />),
    authenticated('/expert/verifications/:id', <ReviewDetail prefix={prefix} scope="mine" />),
    specialist('/expert/workbench', <Workspace prefix={prefix} mobile={mobile} />),
    specialist('/expert/workbench/questions/:id', <QuestionDetail prefix={prefix} scope="workbench" />),
    specialist('/expert/workbench/verifications/:id', <ReviewDetail prefix={prefix} scope="workbench" />),
    admin('/admin/experts', <Workspace prefix={prefix} mobile={mobile} admin />),
    admin('/admin/experts/applications/:id', <ApplicationDetail prefix={prefix} admin />),
    admin('/admin/experts/questions/:id', <QuestionDetail prefix={prefix} scope="admin" />),
    admin('/admin/experts/verifications/:id', <ReviewDetail prefix={prefix} scope="admin" />),
  ] }
}

export const expertRoutes: RouteObject[] = [expertLayout(false), expertLayout(true)]
