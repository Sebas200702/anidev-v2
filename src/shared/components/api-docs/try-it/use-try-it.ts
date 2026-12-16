/**
 * State and request flow of the Try-it panel.
 *
 * @module shared/components/api-docs/try-it/use-try-it
 */
import { buildRequestPath } from '@shared/content/api-docs/samples'
import { useCallback, useEffect, useRef, useState } from 'react'
import { sendRequest } from './send-request'
import type { TryItProps, TryResult } from './types'

const initialValues = ({ endpoint }: TryItProps) => ({
  ...endpoint.example.path,
  ...endpoint.example.query,
})

/**
 * Holds the editable values, the last result and the pending flag.
 * Sending aborts the previous request, so only the latest answer shows.
 */
export function useTryIt(props: TryItProps) {
  const { endpoint, baseUrl } = props
  const [values, setValues] = useState<Record<string, string>>(() =>
    initialValues(props)
  )
  const [result, setResult] = useState<TryResult | null>(null)
  const [pending, setPending] = useState(false)
  const controller = useRef<AbortController | null>(null)

  const pick = (place: 'path' | 'query') =>
    Object.fromEntries(
      endpoint.params
        .filter((param) => param.in === place)
        .map((param) => [param.name, values[param.name] ?? ''])
    )
  const requestPath = buildRequestPath(
    endpoint.path,
    pick('path'),
    pick('query')
  )
  const missing = endpoint.params.filter(
    (param) => param.in === 'path' && !values[param.name]?.trim()
  )

  const send = useCallback(async () => {
    controller.current?.abort()
    const current = new AbortController()
    controller.current = current
    setPending(true)
    try {
      setResult(await sendRequest(`/api${requestPath}`, current.signal))
    } catch {
      return // aborted by a newer request; it owns the state now
    }
    setPending(false)
  }, [requestPath])

  useEffect(() => () => controller.current?.abort(), [])

  return {
    values,
    setValue: (name: string, value: string) =>
      setValues((previous) => ({ ...previous, [name]: value })),
    requestPath,
    curl: `curl "${baseUrl}${requestPath}"`,
    canSend: missing.length === 0 && !pending,
    missing: missing.map((param) => param.name),
    pending,
    result,
    send,
  }
}
