import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { deleteSession, listSessions } from '@/api/kgQa'
import { MobileCardList } from '@/components/common'
import type { QaSession } from '@/types/kgQa'

/**
 * 问答会话历史（M3）
 *
 * 说明：/qa/sessions 返回当前用户全量会话，暂无服务端分页参数，
 * 因此这里先做前端分页与受控批量删除；桌面端用表格，移动端复用
 * M1 的 MobileCardList 卡片列表，满足 360px/390px 视口约束。
 */
export default function QaHistoryPage({ mobile = false }: { mobile?: boolean }) {
  const [rows, setRows] = useState<QaSession[]>([])
  const [checked, setChecked] = useState<number[]>([])
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const pageSize = 10

  const load = () => {
    listSessions()
      .then((list) => {
        setRows(list)
        setChecked([])
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }

  useEffect(load, [])

  /** 翻页时清空已选，符合统一表格/卡片规范 */
  const handlePageChange = (next: number) => {
    setChecked([])
    setPage(next)
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize)

  const toggleAll = () => {
    const ids = pageRows.map((r) => r.id)
    setChecked((prev) => (prev.length === ids.length ? [] : ids))
  }

  const toggleOne = (id: number) => {
    setChecked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const removeSelected = async () => {
    if (checked.length === 0) return
    if (!confirm(`确定删除选中的 ${checked.length} 个会话吗？`)) return
    let ok = 0
    let fail = 0
    for (const id of checked) {
      try {
        await deleteSession(id)
        ok++
      } catch {
        fail++
      }
    }
    alert(`删除完成：成功 ${ok} 个，失败 ${fail} 个`)
    // 删除末页最后一条时回退一页
    if (ok > 0 && pageRows.length === ok && page > 1) handlePageChange(page - 1)
    load()
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">问答会话历史</h2>
        {!mobile && (
          <div className="text-sm text-gray-500">
            已选 {checked.length} 项
            <button
              className="ml-3 rounded bg-red-500 px-3 py-1.5 text-xs text-white disabled:bg-gray-300"
              disabled={checked.length === 0}
              onClick={removeSelected}
            >
              批量删除
            </button>
          </div>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-red-500">{error}</p>}

      <table className={mobile ? 'hidden' : 'w-full border-collapse text-sm'}>
        <thead>
          <tr className="bg-gray-50 text-left text-gray-600">
            <th className="w-10 border-b p-2">
              <input
                type="checkbox"
                checked={checked.length > 0 && checked.length === pageRows.length}
                onChange={toggleAll}
              />
            </th>
            <th className="border-b p-2">会话标题</th>
            <th className="w-40 border-b p-2">创建时间</th>
            <th className="w-40 border-b p-2">最近更新</th>
            <th className="w-24 border-b p-2">操作</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((r) => (
            <tr key={r.id} className="hover:bg-gray-50">
              <td className="border-b p-2">
                <input
                  type="checkbox"
                  checked={checked.includes(r.id)}
                  onChange={() => toggleOne(r.id)}
                />
              </td>
              <td className="border-b p-2">
                <Link className="text-[#2f7d5d] underline" to={`/qa?sessionId=${r.id}`}>
                  {r.title}
                </Link>
              </td>
              <td className="border-b p-2 text-gray-500">{r.createdAt ?? '-'}</td>
              <td className="border-b p-2 text-gray-500">{r.updatedAt ?? '-'}</td>
              <td className="border-b p-2">
                <button
                  className="text-xs text-red-500"
                  onClick={async () => {
                    if (!confirm('确定删除该会话？')) return
                    await deleteSession(r.id)
                    load()
                  }}
                >
                  删除
                </button>
              </td>
            </tr>
          ))}
          {pageRows.length === 0 && (
            <tr>
              <td colSpan={5} className="p-8 text-center text-gray-400">
                暂无会话记录
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {mobile && (
        <MobileCardList<QaSession>
          data={pageRows}
          total={rows.length}
          page={page}
          pageSize={pageSize}
          selectedIds={checked}
          onSelectChange={setChecked}
          onPageChange={handlePageChange}
          onBatchDelete={removeSelected}
          batchDeleteDisabledReason="请先勾选需要删除的会话"
          emptyTitle="暂无会话记录"
          emptyDescription="在「知道问答」中提问后，这里会保存会话记录。"
          renderCard={(r) => (
            <div className="flex items-center justify-between gap-3">
              <Link
                className="truncate text-sm font-medium text-primary underline"
                to={`/m/qa?sessionId=${r.id}`}
              >
                {r.title}
              </Link>
              <button
                className="shrink-0 text-xs text-destructive"
                onClick={async () => {
                  if (!confirm('确定删除该会话？')) return
                  await deleteSession(r.id)
                  load()
                }}
              >
                删除
              </button>
            </div>
          )}
        />
      )}

      <div
        className={
          mobile
            ? 'hidden'
            : 'mt-4 flex items-center justify-end gap-3 text-sm text-gray-600'
        }
      >
        <button
          className="rounded border px-3 py-1 disabled:text-gray-300"
          disabled={page <= 1}
          onClick={() => handlePageChange(page - 1)}
        >
          上一页
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          className="rounded border px-3 py-1 disabled:text-gray-300"
          disabled={page >= totalPages}
          onClick={() => handlePageChange(page + 1)}
        >
          下一页
        </button>
      </div>
    </div>
  )
}
