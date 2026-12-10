import {
  Building2,
  ChevronRight,
  ClipboardList,
  Compass,
  FileBarChart2,
  FolderKanban,
  MapPin,
  NotebookPen,
  Plane,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'

interface FieldNavCard {
  title: string
  description: string
  path: string
  tag: string
  icon: LucideIcon
}

export function FieldHubView({ mobile = false }: { mobile?: boolean }) {
  const prefix = mobile ? '/m/field' : '/field'

  const planningCards: FieldNavCard[] = [
    {
      title: '单位与成员',
      description: '管理调查单位组织、成员角色与跨单位数据隔离边界',
      path: `${prefix}/orgs`,
      tag: 'M7',
      icon: Building2,
    },
    {
      title: '调查项目',
      description: '维护林草野外调查项目周期、责任单位与立项状态',
      path: `${prefix}/projects`,
      tag: 'M7',
      icon: FolderKanban,
    },
    {
      title: '作业区边界',
      description: '规划作业区及子分区 WGS84 坐标边界与预览视图',
      path: `${prefix}/areas`,
      tag: 'M7',
      icon: Compass,
    },
    {
      title: '任务计划',
      description: '发布地面走查与无人机巡航任务，分派作业员与计划点位',
      path: `${prefix}/tasks`,
      tag: 'M7',
      icon: ClipboardList,
    },
  ]

  const executionCards: FieldNavCard[] = [
    {
      title: 'GPS 到达核验',
      description: '调用 WGS84 定位核验点位到达记录，支持人工补位与例外审查',
      path: `${prefix}/gps-check`,
      tag: 'M8',
      icon: MapPin,
    },
    {
      title: '现场观察采集',
      description: '录入野外动植物观察记录、关联影像样本与提交复核',
      path: `${prefix}/observations`,
      tag: 'M8',
      icon: NotebookPen,
    },
    {
      title: '无人机架次管理',
      description: '登记无人机作业架次、航线覆盖范围与影像成果上报',
      path: `${prefix}/drone`,
      tag: 'M8',
      icon: Plane,
    },
    {
      title: '野外成果验收与统计',
      description: '查看任务完成度统计、成果验收审核及结构化报表导出',
      path: `${prefix}/export`,
      tag: 'M8',
      icon: FileBarChart2,
    },
  ]

  const renderGroup = (
    heading: string,
    subtitle: string,
    cards: FieldNavCard[],
  ) => (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-foreground">{heading}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div
        className={
          mobile
            ? 'grid grid-cols-1 gap-2.5'
            : 'grid grid-cols-1 gap-3.5 sm:grid-cols-2'
        }
      >
        {cards.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              className="group flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                      {item.title}
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {item.tag}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
              <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
            </Link>
          )
        })}
      </div>
    </section>
  )

  return (
    <div
      className={
        mobile ? 'w-full space-y-5' : 'mx-auto w-full max-w-5xl space-y-6'
      }
    >
      <header className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <Compass className="size-4" />
          <span>野外调查与协同工作台</span>
        </div>
        <h1 className="mt-1 text-lg font-bold text-foreground sm:text-xl">
          野外作业协同中心
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          覆盖单位项目组织、作业区边界规划、任务分派、WGS84
          现场核验采集、无人机架次与成果验收导出全流程。
        </p>
      </header>

      {renderGroup(
        '组织与作业规划（M7）',
        '单位、调查项目、作业区边界与野外调查任务编排',
        planningCards,
      )}
      {renderGroup(
        '现场执行与验收导出（M8）',
        'GPS 到达核验、现场观察记录、无人机架次及统计导出',
        executionCards,
      )}
    </div>
  )
}
