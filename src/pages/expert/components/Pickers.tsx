import { useState } from 'react'
import { expertApi } from '@/api/expert'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PageResult } from '@/types/common'
import type { LongId, Search } from '@/types/expert'
import { useLoad } from '../hooks'
import { ErrorBox, Loading } from './ExpertUi'

function Picker<T>({ label, chosen, onChoose, load, describe, rowId }: {
  label: string; chosen?: LongId; onChoose: (id: LongId | undefined, text?: string) => void
  load: (params: Search) => Promise<PageResult<T>>; describe: (row: T) => string; rowId: (row: T) => LongId
}) {
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState('')
  const { data, error, loading, refresh } = useLoad(keyword + ':' + page, () => load({ keyword, page, pageSize: 5 }))
  return <div className="flex min-w-0 flex-col gap-2">
    <div className="flex min-w-0 flex-wrap gap-2">
      <Input aria-label={label} placeholder={label} className="min-w-24 flex-1" value={input} onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setKeyword(input.trim()); setPage(1) } }} />
      <Button type="button" variant="outline" onClick={() => { setKeyword(input.trim()); setPage(1) }}>查询</Button>
    </div>
    <ErrorBox message={error} retry={refresh} />
    {loading ? <Loading /> : null}
    {data && !data.records.length ? <EmptyState title="未找到匹配结果" description="请修改搜索关键词。" /> : null}
    {data?.records.map((record) => {
      const current = String(rowId(record)) === String(chosen)
      return <Button key={String(rowId(record))} type="button" variant={current ? 'secondary' : 'outline'}
        className="h-auto min-h-9 justify-start whitespace-normal text-left [overflow-wrap:anywhere]" aria-pressed={current}
        onClick={() => { setSelected(describe(record)); onChoose(rowId(record), describe(record)) }}>{describe(record)}</Button>
    })}
    {data && data.totalPages > 1 ? <div className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" variant="outline" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>上一页</Button>
      <span className="text-sm">{data.page} / {data.totalPages}</span>
      <Button type="button" size="sm" variant="outline" disabled={data.page >= data.totalPages} onClick={() => setPage(data.page + 1)}>下一页</Button>
    </div> : null}
    {chosen !== undefined ? <div className="flex flex-wrap items-center gap-2 text-sm [overflow-wrap:anywhere]">
      <span>已选 {selected || String(chosen)}</span>
      <Button type="button" size="sm" variant="ghost" onClick={() => { setSelected(''); onChoose(undefined) }}>取消选择</Button>
    </div> : null}
  </div>
}

export function SpecialistPicker({ value, onChange }: { value?: LongId; onChange: (id: LongId | undefined) => void }) {
  return <Picker label="搜索专家姓名或专业方向" chosen={value} onChoose={onChange} load={expertApi.specialists}
    rowId={(row) => row.expertId} describe={(row) => row.displayName + ' · ' + row.specialty} />
}

export function SpeciesPicker({ value, onChange }: { value?: LongId; onChange: (id: LongId | undefined) => void }) {
  return <Picker label="按物种中文名或学名查询" chosen={value} onChoose={onChange} load={expertApi.species}
    rowId={(row) => row.id} describe={(row) => row.cnName + (row.scientificName ? ' · ' + row.scientificName : '')} />
}
