/**
 * @module domains/settings/__tests__/utils/new-playlist
 */
import {
  createPlaylist,
  readPlaylistVisibility,
} from '@settings/utils/new-playlist'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@utils/ensure-session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/ensure-session')>()),
  ensureSession: async () => true,
}))

describe('readPlaylistVisibility', () => {
  it.each(['private', 'unlisted', 'published'])('keeps %s', (value) => {
    expect(readPlaylistVisibility(() => value)).toBe(value)
  })
  it('is private when nothing, or something else, is stored', () => {
    expect(readPlaylistVisibility(() => undefined)).toBe('private')
    expect(readPlaylistVisibility(() => 'everyone')).toBe('private')
  })
})

describe('createPlaylist', () => {
  const answer = (status: number, body: unknown) =>
    vi.fn().mockResolvedValue({ status, json: async () => body })

  it('creates it with the visibility the person chose', async () => {
    const fetcher = answer(201, { data: { id: 7, name: 'Openings' } })
    const result = await createPlaylist('Openings', {
      fetcher,
      read: () => 'unlisted',
    })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/user/playlists')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      name: 'Openings',
      visibility: 'unlisted',
    })
    expect(result).toEqual({ ok: true, id: 7 })
  })

  it('ensures a session first and does not call the API without one', async () => {
    const order: string[] = []
    const fetcher = vi.fn(async () => {
      order.push('post')
      return {
        status: 201,
        json: async () => ({ data: { id: 1 } }),
      } as unknown as Response
    })
    const ensure = vi.fn(async () => {
      order.push('ensure')
      return true
    })
    await createPlaylist('A', { fetcher, ensure, read: () => 'private' })
    expect(order).toEqual(['ensure', 'post'])

    const refused = await createPlaylist('A', {
      fetcher,
      ensure: async () => false,
      read: () => 'private',
    })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(refused).toEqual({
      ok: false,
      message: 'Could not create the playlist. Try again.',
    })
  })

  it('says why it failed', async () => {
    const fetcher = answer(409, { error: 'Too many playlists' })
    expect(await createPlaylist('A', { fetcher })).toEqual({
      ok: false,
      message: 'Too many playlists',
    })
  })

  it('does not throw without a network', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('offline'))
    expect(await createPlaylist('A', { fetcher })).toEqual({
      ok: false,
      message: 'Could not create the playlist. Try again.',
    })
  })
})
