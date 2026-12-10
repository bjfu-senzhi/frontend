import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/request'
import { expertError } from '@/api/expert'

export function useLoad<T>(identity: string, load: () => Promise<T>) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  const key = identity + ':' + revision
  const get = useEffectEvent(load)
  useEffect(() => {
    let current = true
    Promise.resolve().then(() => get()).then(
      (data) => { if (current) setResult({ key, data }) },
      (error: unknown) => { if (current) setResult({ key, error: expertError(error) }) },
    )
    return () => { current = false }
  }, [key])
  const latest = result?.key === key ? result : undefined
  return { data: latest?.data, error: latest?.error, loading: !latest, refresh: () => setRevision((n) => n + 1) }
}

export function useCommand(refresh?: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const executing = useRef(false)
  async function run<T>(command: () => Promise<T>, success: (value: T) => void = () => refresh?.()) {
    if (executing.current) return
    executing.current = true
    setBusy(true)
    setError(undefined)
    try {
      const result = await command()
      success(result)
      toast.success('操作已完成')
    } catch (reason) {
      const message = expertError(reason)
      setError(message)
      toast.error(message)
      if (reason instanceof ApiError && reason.code === 409 && !/additive expert grant/i.test(reason.message)) refresh?.()
    } finally {
      executing.current = false
      setBusy(false)
    }
  }
  return { busy, error, run }
}
