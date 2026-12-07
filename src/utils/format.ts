export function formatDateTime(
  value?: string | number | Date | null,
  fallback = '-',
): string {
  if (value === undefined || value === null || value === '') {
    return fallback
  }

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value : fallback
  }

  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export function formatTime(
  value?: string | number | Date | null,
  fallback = '-',
): string {
  if (value === undefined || value === null || value === '') {
    return fallback
  }

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value : fallback
  }

  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function formatFileSize(bytes?: number | null): string {
  if (bytes === undefined || bytes === null || Number.isNaN(bytes) || bytes < 0) {
    return '-'
  }
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function formatCoordinate(
  value?: number | null,
  decimals = 6,
  fallback = '-',
): string {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return fallback
  }
  return value.toFixed(decimals)
}

export function maskPhone(phone?: string | null): string {
  if (!phone) return '-'
  const trimmed = phone.trim()
  if (trimmed.length < 7) return trimmed
  return `${trimmed.slice(0, 3)}****${trimmed.slice(-4)}`
}

export function maskEmail(email?: string | null): string {
  if (!email) return '-'
  const [local, domain] = email.split('@')
  if (!domain) return email
  if (local.length <= 2) return `${local[0] ?? '*'}***@${domain}`
  return `${local.slice(0, 2)}***@${domain}`
}
