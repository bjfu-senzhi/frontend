export function formatTime(value?: string) {
  if (!value) return '暂无'
  return value.replace('T', ' ').slice(0, 16)
}
