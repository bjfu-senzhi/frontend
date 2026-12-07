export interface NativeLocationResult {
  longitude: number
  latitude: number
  accuracy?: number
  source: 'android-bridge'
}

export interface AndroidBridgeInterface {
  getLocation?: () =>
    | string
    | { longitude: number; latitude: number; accuracy?: number }
    | Promise<string | { longitude: number; latitude: number; accuracy?: number }>
  pickFile?: (
    accept?: string,
  ) =>
    | string
    | File
    | { name?: string; mimeType?: string; base64?: string }
    | Promise<
        string | File | { name?: string; mimeType?: string; base64?: string } | null
      >
    | null
  openCamera?: () =>
    | string
    | File
    | { name?: string; mimeType?: string; base64?: string }
    | Promise<
        string | File | { name?: string; mimeType?: string; base64?: string } | null
      >
    | null
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeInterface
  }
}

export function hasAndroidBridge(): boolean {
  return typeof window !== 'undefined' && typeof window.AndroidBridge === 'object' && window.AndroidBridge !== null
}

function parseNativeLocationPayload(raw: unknown): NativeLocationResult {
  const parsed = typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : (raw as Record<string, unknown>)
  const longitude = Number(parsed?.longitude ?? parsed?.lng)
  const latitude = Number(parsed?.latitude ?? parsed?.lat)
  const accuracy =
    parsed?.accuracy !== undefined ? Number(parsed.accuracy) : undefined

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    throw new Error('Android 原生定位返回了无效坐标')
  }

  return {
    longitude,
    latitude,
    accuracy: accuracy !== undefined && Number.isFinite(accuracy) ? accuracy : undefined,
    source: 'android-bridge',
  }
}

export async function requestNativeLocation(): Promise<NativeLocationResult> {
  if (!hasAndroidBridge() || typeof window.AndroidBridge?.getLocation !== 'function') {
    throw new Error('当前环境未检测到 AndroidBridge 原生定位能力，请使用手动输入或地图选点')
  }

  const result = await window.AndroidBridge.getLocation()
  return parseNativeLocationPayload(result)
}

function base64ToFile(
  base64: string,
  fileName = `bridge_${Date.now()}.jpg`,
  mimeType = 'image/jpeg',
): File {
  const cleanBase64 = base64.includes(',') ? base64.split(',')[1] : base64
  const binary = atob(cleanBase64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new File([bytes], fileName, { type: mimeType })
}

export async function requestNativeFilePick(accept?: string): Promise<File | null> {
  if (!hasAndroidBridge()) {
    return null
  }

  const picker = window.AndroidBridge?.pickFile ?? window.AndroidBridge?.openCamera
  if (typeof picker !== 'function') {
    return null
  }

  const raw = await picker(accept)
  if (!raw) {
    return null
  }
  if (raw instanceof File) {
    return raw
  }

  const payload =
    typeof raw === 'string'
      ? (JSON.parse(raw) as { name?: string; mimeType?: string; base64?: string })
      : raw

  if (payload?.base64) {
    return base64ToFile(
      payload.base64,
      payload.name || `bridge_${Date.now()}.jpg`,
      payload.mimeType || 'image/jpeg',
    )
  }

  return null
}
