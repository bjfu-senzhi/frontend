import { useParams } from 'react-router-dom'
import { TaskPlanPage } from '@/pages/taskplan/TaskPlanPage'
import { WorkAreaPage } from '@/pages/workarea/WorkAreaPage'

export function AreaDetailRoute({ mobile = false }: { mobile?: boolean }) {
  const { id } = useParams()
  return <WorkAreaPage mobile={mobile} initialAreaId={Number(id)} />
}

export function TaskPlanDetailRoute({
  mobile = false,
  edit = false,
}: {
  mobile?: boolean
  edit?: boolean
}) {
  const { id } = useParams()
  return (
    <TaskPlanPage
      mobile={mobile}
      initialTaskId={Number(id)}
      editTask={edit}
    />
  )
}
