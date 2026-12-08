/**
 * 后端所有接口统一返回 { code, message, data }。
 * 这个类型只是把这个结构告诉 TypeScript，方便编辑器检查。
 */
interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
}

/** 统一请求错误。页面捕获后可以直接显示 message。 */
export class ApiError extends Error {
  readonly code: number
  readonly status: number

  constructor(message: string, code: number, status: number) {
    super(message)
    this.name = "ApiError"
    this.code = code
    this.status = status
  }
}

function isEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "message" in value &&
    "data" in value
  )
}

/**
 * 统一请求函数。
 *
 * 答辩理解：页面不直接调用 fetch，而是统一走这里。
 * - 自动在路径前补 /api
 * - credentials: include 负责携带 JSESSIONID
 * - 把 { code, message, data } 拆开，成功时只返回 data
 */
export async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
  })

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError("服务器返回了无法解析的响应", 500, response.status)
  }

  if (!response.ok || !isEnvelope<T>(payload) || payload.code !== 200) {
    const message =
      isEnvelope<T>(payload) && payload.message
        ? payload.message
        : `请求失败（HTTP ${response.status}）`
    const code = isEnvelope<T>(payload) ? payload.code : response.status
    throw new ApiError(message, code, response.status)
  }

  return payload.data
}

/** 把 { page: 1, keyword: '北京' } 变成 ?page=1&keyword=北京。 */
export function toQuery(
  values: Record<string, string | number | boolean | undefined | null>,
): string {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value))
    }
  })
  const query = params.toString()
  return query ? `?${query}` : ""
}
