/**
 * Play log: records that a music track started (`POST /api/music/:id/play`).
 *
 * @module domains/player/services/play-log/service
 * @remarks
 * Fired once per start. The server dedupes plays of the same listener inside
 * 60 s, so a retry is harmless. Failures are swallowed: a missed log must
 * never interrupt playback.
 */
import type { MediaItem } from '@player/types'

/** Transport seams, replaced in tests. */
export interface PlayLogDeps {
  sendBeacon?: (url: string, data: Blob) => boolean
  fetcher?: typeof fetch
}

const defaultBeacon = (): PlayLogDeps['sendBeacon'] =>
  typeof navigator === 'undefined' || !navigator.sendBeacon
    ? undefined
    : navigator.sendBeacon.bind(navigator)

/** Logs a full play of `item` when it is a music track. */
export const logMusicPlay = (item: MediaItem, deps: PlayLogDeps = {}): void => {
  if (item.kind !== 'music') return
  const url = `/api/music/${item.payload.musicId}/play`
  const body = JSON.stringify({ source: 'full' })
  const beacon = deps.sendBeacon ?? defaultBeacon()
  const blob = new Blob([body], { type: 'application/json' })
  if (beacon?.(url, blob)) return
  const fetcher = deps.fetcher ?? globalThis.fetch
  fetcher?.(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {})
}
