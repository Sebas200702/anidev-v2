/**
 * `data` of a public API answer, read in the browser.
 *
 * @module domains/party/components/RoomNow/use-json
 */
import { useEffect, useState } from 'react'

/** `null` without a path, until it answers and when it cannot. */
export const useJson = <T>(path: string | undefined): T | null => {
  const [data, setData] = useState<T | null>(null)
  useEffect(() => {
    setData(null)
    if (!path) return
    const controller = new AbortController()
    fetch(path, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { data?: T | null } | null) => setData(body?.data ?? null))
      // What the room already knows is enough.
      .catch(() => undefined)
    return () => controller.abort()
  }, [path])
  return data
}
