import { useEffect, useState } from 'react'

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '请求失败，请检查网络或登录状态'
}

// 仅接受当前请求的结果，避免快速切换筛选时旧响应覆盖新数据。
export function useM9Data<T>(key: string, load: () => Promise<T>) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>()
  const requestKey = `${key}:${version}`
  useEffect(() => {
    let active = true
    Promise.resolve().then(load).then(data => {
      if (active) setState({ key: requestKey, data })
    }).catch(error => {
      if (active) setState({ key: requestKey, error: errorMessage(error) })
    })
    return () => { active = false }
  // load 的所有查询参数均编码在 key 中，避免内联函数导致重复请求。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey])
  return {
    data: state?.key === requestKey ? state.data : undefined,
    error: state?.key === requestKey ? state.error : undefined,
    loading: state?.key !== requestKey,
    reload: () => setVersion(v => v + 1),
  }
}
