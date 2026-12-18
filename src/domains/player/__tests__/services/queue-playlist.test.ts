/**
 * "Save as playlist": the queue's songs become a playlist.
 *
 * @module domains/player/__tests__/services/queue-playlist
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const create = vi.hoisted(() => vi.fn())
vi.mock('@settings/utils/new-playlist', () => ({ createPlaylist: create }))

import {
  queueMusicIds,
  saveQueueAsPlaylist,
} from '@player/services/queue-playlist'

const ok = () => ({ ok: true }) as Response

describe('queueMusicIds', () => {
  it('lists each song once, in play order, skipping the rest', () => {
    const items = {
      a: { kind: 'music', payload: { musicId: 5 } },
      b: { kind: 'episode', payload: { malId: 1 } },
      c: { kind: 'music', payload: { musicId: 7 } },
      d: { kind: 'music', payload: { musicId: 5 } },
    }
    expect(queueMusicIds(items as never, ['a', 'b', 'c', 'd'])).toEqual([5, 7])
  })
})

describe('saveQueueAsPlaylist', () => {
  beforeEach(() => {
    create.mockReset()
  })

  it('creates the playlist with the setting and adds every song', async () => {
    create.mockResolvedValue({ ok: true, id: 9 })
    const fetcher = vi.fn(async () => ok())
    const result = await saveQueueAsPlaylist('My queue', [5, 7], fetcher)
    expect(create).toHaveBeenCalledWith('My queue')
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher).toHaveBeenCalledWith(
      '/api/user/playlists/9/tracks',
      expect.objectContaining({ method: 'POST', body: '{"musicId":5}' })
    )
    expect(result).toEqual({ ok: true, id: 9 })
  })

  it('says so when the playlist could not be created', async () => {
    create.mockResolvedValue({ ok: false, message: 'Sign in first.' })
    const fetcher = vi.fn()
    const result = await saveQueueAsPlaylist('My queue', [5], fetcher)
    expect(result).toEqual({ ok: false, message: 'Sign in first.' })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('has nothing to save without songs', async () => {
    const result = await saveQueueAsPlaylist('My queue', [], vi.fn())
    expect(result.ok).toBe(false)
    expect(create).not.toHaveBeenCalled()
  })
})
