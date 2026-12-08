import type { ReactNode } from "react"
import { Navigate, Route, Routes, useParams } from "react-router-dom"
import { M7Shell } from "@/pages/org/components/M7Shell"
import { OrganizationPage } from "@/pages/org/OrganizationPage"
import { ProjectPage } from "@/pages/org/ProjectPage"
import { TaskPlanPage } from "@/pages/taskplan/TaskPlanPage"
import { WorkAreaPage } from "@/pages/workarea/WorkAreaPage"

function AreaDetail({ mobile }: { mobile: boolean }) {
  const { id } = useParams()
  return <WorkAreaPage mobile={mobile} initialAreaId={Number(id)} />
}

function TaskPlanDetail({
  mobile,
  edit,
}: {
  mobile: boolean
  edit?: boolean
}) {
  const { id } = useParams()
  return <TaskPlanPage mobile={mobile} initialTaskId={Number(id)} editTask={edit} />
}

function Page({
  children,
}: {
  children: ReactNode
}) {
  return <M7Shell>{children}</M7Shell>
}

export function OrgAreaPlanRoutes() {
  return (
    // 同一个业务页面注册两次：桌面端无 /m 前缀，移动端使用 /m 前缀。
    <Routes>
      <Route
        path="/field/orgs"
        element={
          <Page>
            <OrganizationPage />
          </Page>
        }
      />
      <Route
        path="/field/projects"
        element={
          <Page>
            <ProjectPage />
          </Page>
        }
      />
      <Route
        path="/field/areas"
        element={
          <Page>
            <WorkAreaPage />
          </Page>
        }
      />
      <Route
        path="/field/areas/:id"
        element={
          <Page>
            <AreaDetail mobile={false} />
          </Page>
        }
      />
      <Route
        path="/field/tasks"
        element={
          <Page>
            <TaskPlanPage />
          </Page>
        }
      />
      <Route
        path="/field/tasks/:id/plan"
        element={
          <Page>
            <TaskPlanDetail mobile={false} edit />
          </Page>
        }
      />
      <Route
        path="/m/field/orgs"
        element={
          <Page>
            <OrganizationPage mobile />
          </Page>
        }
      />
      <Route
        path="/m/field/projects"
        element={
          <Page>
            <ProjectPage mobile />
          </Page>
        }
      />
      <Route
        path="/m/field/areas"
        element={
          <Page>
            <WorkAreaPage mobile />
          </Page>
        }
      />
      <Route
        path="/m/field/areas/:id"
        element={
          <Page>
            <AreaDetail mobile />
          </Page>
        }
      />
      <Route
        path="/m/field/tasks"
        element={
          <Page>
            <TaskPlanPage mobile />
          </Page>
        }
      />
      <Route
        path="/m/field/tasks/:id/plan"
        element={
          <Page>
            <TaskPlanDetail mobile edit />
          </Page>
        }
      />
      {/* 访问不存在的路径时，默认回到单位列表。 */}
      <Route path="*" element={<Navigate to="/field/orgs" replace />} />
    </Routes>
  )
}
