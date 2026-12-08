/** 日期工具：在 datetime-local 输入框值与后端 LocalDateTime 字符串之间转换 */

/** Date → datetime-local 的值（YYYY-MM-DDTHH:mm） */
export function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** datetime-local 的值 → 后端可解析的 ISO-like 字符串（YYYY-MM-DDTHH:mm:ss） */
export function toIsoLike(value: string): string | null {
  if (!value) return null
  return value.length === 16 ? `${value}:00` : value
}
