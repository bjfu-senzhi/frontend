import { useSearchParams } from 'react-router-dom'
import { ApplicationList } from './Applications'
import { QuestionList } from './Questions'
import { ReviewList } from './Reviews'
import { ActionLink, Page, Panel } from './components/ExpertUi'

export function Workspace({ prefix, mobile, admin = false }: { prefix: string; mobile: boolean; admin?: boolean }) {
  const [params] = useSearchParams()
  const tabs = admin ? [['applications', '认证审批'], ['questions', '问答分派'], ['verifications', '复核分派']]
    : [['questions', '当前问答'], ['history', '历史问答'], ['verifications', '复核任务']]
  const current = tabs.find(([key]) => key === params.get('tab')) ?? tabs[0]
  const base = prefix + (admin ? '/admin/experts' : '/expert/workbench')
  return <Page prefix={prefix} title={admin ? '专家协作管理' : '专家工作台'} description={admin
    ? '审核认证申请、为专家问题及复核任务分派处理人。' : '查看本人被分派的任务和历史处理记录。'}>
    <nav aria-label="工作台列表" className="flex flex-wrap gap-2">
      {tabs.map(([key, title]) => <ActionLink key={key} to={base + '?tab=' + key} primary={current[0] === key}>{title}</ActionLink>)}
    </nav>
    <Panel title={current[1]}>
      {current[0] === 'applications' ? <ApplicationList prefix={prefix} mobile={mobile} admin /> :
        current[0] === 'verifications' ? <ReviewList key={current[0]} prefix={prefix} mobile={mobile} scope={admin ? 'admin' : 'workbench'} /> :
          <QuestionList key={current[0]} prefix={prefix} mobile={mobile} scope={admin ? 'admin' : 'workbench'} history={current[0] === 'history'} />}
    </Panel>
  </Page>
}
