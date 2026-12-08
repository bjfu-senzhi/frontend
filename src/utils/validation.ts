export const UPLOAD_ALLOWED_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'wav',
  'mp3',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
] as const

export const UPLOAD_MAX_SIZE_BYTES = 20 * 1024 * 1024

export function validateUsername(username: string): string | null {
  const trimmed = username.trim()
  if (!trimmed) {
    return '请输入用户名'
  }
  if (trimmed.length < 4 || trimmed.length > 64) {
    return '用户名长度须为 4 到 64 个字符'
  }
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return '用户名仅支持英文字母、数字和下划线'
  }
  return null
}

export function validatePassword(password: string): string | null {
  if (!password) {
    return '请输入密码'
  }
  if (password.length < 8 || password.length > 64) {
    return '密码长度须为 8 到 64 个字符'
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return '密码必须同时包含字母和数字'
  }
  return null
}

export function validateUploadFile(
  file: File,
  allowedExtensions: readonly string[] = UPLOAD_ALLOWED_EXTENSIONS,
): string | null {
  const fileName = file.name || ''
  const dotIndex = fileName.lastIndexOf('.')
  const ext = dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : ''

  if (!ext || !allowedExtensions.map((item) => item.toLowerCase()).includes(ext)) {
    return `不支持的文件格式（.${ext || '未知'}），仅支持 ${allowedExtensions.join(', ')}`
  }

  if (file.size <= 0) {
    return '文件内容不能为空'
  }

  if (file.size > UPLOAD_MAX_SIZE_BYTES) {
    return '文件大小不能超过 20 MB'
  }

  return null
}

export function validateWgs84Coordinate(
  longitude: number,
  latitude: number,
): string | null {
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return '经度须在 -180 到 180 之间'
  }
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return '纬度须在 -90 到 90 之间'
  }
  return null
}
