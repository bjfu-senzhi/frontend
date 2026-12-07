import { useEffect, useState } from 'react'

import { deleteSession, listSessions } from '@/api/kgQa'
import type { QaSession } from '@/types/kgQa'

/**
 * 问答会话历史（M3）
 *
 * 说明：统一表格组件 UnifiedDataTable 尚未由 M1 提供，
 * 这里先用原生 table 实现复选、批量删除与分页，等公共组件就绪后替换。
 */
export default function QaHistoryPage() {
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

  // 翻页时清空已选，符合统一表格规范
  useEffect(() => {
    setChecked([])
  }, [page])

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
    if (ok > 0 && pageRows.length === ok && page > 1) setPage(page - 1)
    load()
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">问答会话历史</h2>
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
      </div>

      {error && <p className="mb-2 text-sm text-red-500">{error}</p>}

      <table className="w-full border-collapse text-sm">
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
                <a className="text-[#2f7d5d] underline" href={`#/qa?sessionId=${r.id}`}>
                  {r.title}
                </a>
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

      <div className="mt-4 flex items-center justify-end gap-3 text-sm text-gray-600">
        <button
          className="rounded border px-3 py-1 disabled:text-gray-300"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          上一页
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          className="rounded border px-3 py-1 disabled:text-gray-300"
          disabled={page >= totalPages}
          onClick={() => setPage(page + 1)}
        >
          下一页
        </button>
      </div>
    </div>
  )
}
