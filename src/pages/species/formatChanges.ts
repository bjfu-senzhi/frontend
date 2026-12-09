const FIELD_LABELS: Record<string, string> = {
  habitat: '生境',
  morphology: '形态特征',
  intro: '简介',
  source: '资料来源',
  alias: '别名',
  protectedLevel: '保护级别',
  cnName: '中文名',
  scientificName: '学名',
}

/** 把修订 changesJson 转成「生境：xxx；简介：yyy」形式的单行摘要 */
export function formatChanges(changesJson?: string | null): string {
  if (!changesJson) return '—'
  try {
    const parsed = JSON.parse(changesJson) as Record<string, unknown>
    const parts = Object.entries(parsed)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => `${FIELD_LABELS[key] ?? key}：${String(value)}`)
    return parts.length > 0 ? parts.join('；') : changesJson
  } catch {
    return changesJson
  }
}
