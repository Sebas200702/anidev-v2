/**
 * What the episode on is about, read from its public detail.
 *
 * @module domains/party/components/RoomNow/use-synopsis
 */
import type { MediaItem } from '@player/types'
import { useEffect, useState } from 'react'

export const useSynopsis = (item: MediaItem | undefined): string | null => {
  const [text, setText] = useState<string | null>(null)
  const path =
    item?.kind === 'episode'
      ? `/api/anime/${item.payload.malId}/episodes/${item.payload.number}`
      : undefined
  useEffect(() => {
    setText(null)
    if (!path) return
    const controller = new AbortController()
    fetch(path, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { data?: { synopsis?: string | null } } | null) =>
        setText(body?.data?.synopsis ?? null)
      )
      // Without it the title is enough.
      .catch(() => undefined)
    return () => controller.abort()
  }, [path])
  return text
}
