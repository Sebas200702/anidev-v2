/**
 * Unit tests for the music play log.
 *
 * @module domains/player/__tests__/services/play-log
 */
import type { MediaItem } from '@player/types'
import { logMusicPlay } from '@player/services/play-log'
import { describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

describe('logMusicPlay', () => {
  it('beacons a full play for a music item', () => {
    const sendBeacon = vi.fn(() => true)
    logMusicPlay(
      {
        ...makeItem('a'),
        kind: 'music',
        payload: { musicId: 9, mode: 'audio' },
      } as MediaItem,
      { sendBeacon }
    )
    expect(sendBeacon).toHaveBeenCalledWith(
      '/api/music/9/play',
      expect.any(Blob)
    )
  })

  it('falls back to fetch when the beacon is refused', () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }))
    logMusicPlay(makeItem('a'), {
      sendBeacon: () => false,
      fetcher: fetcher as unknown as typeof fetch,
    })
    expect(fetcher).toHaveBeenCalledWith(
      '/api/music/1/play',
      expect.objectContaining({ method: 'POST', keepalive: true })
    )
  })

  it('ignores other kinds', () => {
    const sendBeacon = vi.fn(() => true)
    logMusicPlay(
      {
        ...makeItem('a'),
        kind: 'trailer',
        payload: { youtubeId: 'x' },
      } as never,
      { sendBeacon }
    )
    expect(sendBeacon).not.toHaveBeenCalled()
  })
})
