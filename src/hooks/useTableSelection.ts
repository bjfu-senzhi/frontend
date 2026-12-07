import { useCallback, useState } from 'react'

export function useTableSelection(initialIds: number[] = []) {
  const [selectedIds, setSelectedIds] = useState<number[]>(initialIds)

  const toggleOne = useCallback((id: number, checked?: boolean) => {
    setSelectedIds((prev) => {
      const exists = prev.includes(id)
      const nextChecked = checked !== undefined ? checked : !exists
      if (nextChecked) {
        return exists ? prev : [...prev, id]
      }
      return exists ? prev.filter((item) => item !== id) : prev
    })
  }, [])

  const togglePageAll = useCallback((pageIds: number[], checked?: boolean) => {
    setSelectedIds((prev) => {
      const allSelected =
        pageIds.length > 0 && pageIds.every((id) => prev.includes(id))
      const nextChecked = checked !== undefined ? checked : !allSelected

      if (nextChecked) {
        const merged = new Set(prev)
        pageIds.forEach((id) => merged.add(id))
        return Array.from(merged)
      }

      const pageIdSet = new Set(pageIds)
      return prev.filter((id) => !pageIdSet.has(id))
    })
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedIds([])
  }, [])

  const isAllPageSelected = useCallback(
    (pageIds: number[]) =>
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id)),
    [selectedIds],
  )

  const isSomePageSelected = useCallback(
    (pageIds: number[]) =>
      pageIds.some((id) => selectedIds.includes(id)) &&
      !pageIds.every((id) => selectedIds.includes(id)),
    [selectedIds],
  )

  const resolvePageAfterDelete = useCallback(
    (page: number, deletedCount: number, currentItemsCount: number): number => {
      if (page > 1 && deletedCount > 0 && deletedCount >= currentItemsCount) {
        return Math.max(1, page - 1)
      }
      return Math.max(1, page)
    },
    [],
  )

  return {
    selectedIds,
    setSelectedIds,
    toggleOne,
    togglePageAll,
    clearSelection,
    isAllPageSelected,
    isSomePageSelected,
    resolvePageAfterDelete,
  }
}
