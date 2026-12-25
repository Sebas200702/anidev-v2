/**
 * "Save as playlist" toasts (T2, S5).
 *
 * @module domains/player/__tests__/services/queue-playlist-feedback
 */
import { saveQueueWithFeedback } from '@player/services/queue-playlist'
import { createPlaylist } from '@settings/utils/new-playlist'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'

vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))
vi.mock('@settings/utils/new-playlist', () => ({ createPlaylist: vi.fn() }))

const reply = (status: number) => ({ ok: status < 300, status }) as Response
const fetcher = vi.fn(async () => reply(201))

beforeEach(() => {
  vi.clearAllMocks()
  fetcher.mockImplementation(async () => reply(201))
  vi.mocked(createPlaylist).mockResolvedValue({ ok: true, id: 9 })
})

const save = (ids = [1, 2]) => saveQueueWithFeedback('Mix', ids, fetcher)

describe('saveQueueWithFeedback', () => {
  it('shows working, then success in place with Undo', async () => {
    await expect(save()).resolves.toBe(true)
    expect(toasts()).toMatchObject([
      { kind: 'working', title: 'Saving 2 songs to a playlist' },
      { kind: 'success', title: 'Queue saved as a playlist' },
    ])
    expect(new Set(toasts().map((entry) => entry.id)).size).toBe(1)
  })

  it('Undo deletes the playlist, and reports a refusal', async () => {
    await save()
    fetcher.mockImplementationOnce(async () => reply(500))
    await pressAction()
    expect(fetcher).toHaveBeenLastCalledWith('/api/user/playlists/9', {
      method: 'DELETE',
    })
    expect(lastToast()).toMatchObject({
      kind: 'error',
      title: 'Could not delete the playlist',
    })
    await pressAction()
    expect(lastToast()).toMatchObject({
      kind: 'removed',
      title: 'Playlist deleted',
    })
  })

  it('offers Retry when nothing was created', async () => {
    vi.mocked(createPlaylist).mockResolvedValueOnce({
      ok: false,
      message: 'Sign in first.',
    })
    await expect(save()).resolves.toBe(false)
    expect(lastToast()).toMatchObject({
      kind: 'error',
      title: 'Could not save the playlist',
      detail: 'Sign in first.',
      action: { label: 'Retry' },
    })
    await pressAction()
    await vi.waitFor(() =>
      expect(lastToast().title).toBe('Queue saved as a playlist')
    )
  })

  it('reports a partial save without a Retry that would duplicate it', async () => {
    fetcher.mockImplementation(async () => reply(500))
    await save()
    expect(lastToast()).toMatchObject({
      kind: 'error',
      title: 'The playlist was created, but some songs could not be added.',
    })
    expect(lastToast().action).toBeUndefined()
  })

  it('says when there is nothing to save', async () => {
    await save([])
    expect(lastToast()).toMatchObject({
      kind: 'info',
      title: 'There are no songs in the queue to save.',
    })
  })
})
