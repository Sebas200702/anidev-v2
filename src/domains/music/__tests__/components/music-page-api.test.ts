/**
 * Tests for the requests the song page makes: like, and saving to playlists.
 * The fetcher is injected, so nothing touches the network.
 *
 * @module domains/music/__tests__/components/music-page-api
 */
import { describe, expect, it, vi } from 'vitest'
import {
  addToPlaylist,
  createPlaylist,
  listPlaylists,
  sendLike,
} from '@music/components/music-page/api'

const reply = (status: number, body: unknown = {}) =>
  vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  )

describe('sendLike', () => {
  it('PUTs a like and returns the new count', async () => {
    const fetcher = reply(200, { data: { liked: true, likeCount: 8 } })
    expect(await sendLike(fetcher, 7, true)).toEqual({ ok: true, likeCount: 8 })
    expect(fetcher).toHaveBeenCalledWith('/api/music/7/like', { method: 'PUT' })
  })

  it('DELETEs to remove it', async () => {
    const fetcher = reply(200, { data: { liked: false, likeCount: 7 } })
    await sendLike(fetcher, 7, false)
    expect(fetcher).toHaveBeenCalledWith('/api/music/7/like', {
      method: 'DELETE',
    })
  })

  it('reports the status when the request is refused or fails', async () => {
    expect(await sendLike(reply(401), 7, true)).toEqual({
      ok: false,
      status: 401,
    })
    const broken = vi.fn().mockRejectedValue(new Error('offline'))
    expect(await sendLike(broken, 7, true)).toEqual({ ok: false, status: 0 })
  })
})

describe('listPlaylists', () => {
  it('returns only the playlists the user owns', async () => {
    const fetcher = reply(200, {
      data: [
        { id: 1, name: 'Favoritos', ownerKind: 'user', trackCount: 3 },
        { id: 2, name: 'Sistema', ownerKind: 'system', trackCount: 9 },
      ],
    })
    expect(await listPlaylists(fetcher)).toEqual([
      { id: 1, name: 'Favoritos', trackCount: 3 },
    ])
  })

  it('is undefined when the request fails', async () => {
    expect(await listPlaylists(reply(500))).toBeUndefined()
  })
})

describe('addToPlaylist', () => {
  it('maps the answers to what the viewer should read', async () => {
    expect(await addToPlaylist(reply(201), 1, 7)).toBe('added')
    expect(
      await addToPlaylist(
        reply(409, { code: 'PLAYLIST_TRACK_DUPLICATE' }),
        1,
        7
      )
    ).toBe('duplicate')
    expect(await addToPlaylist(reply(409, { code: 'OTHER' }), 1, 7)).toBe(
      'error'
    )
    expect(await addToPlaylist(reply(500), 1, 7)).toBe('error')
  })

  it('posts the song id to the playlist tracks', async () => {
    const fetcher = reply(201)
    await addToPlaylist(fetcher, 4, 7)
    expect(fetcher).toHaveBeenCalledWith('/api/user/playlists/4/tracks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ musicId: 7 }),
    })
  })
})

describe('createPlaylist', () => {
  it('returns the created playlist', async () => {
    const fetcher = reply(201, { data: { id: 9, name: 'Nueva' } })
    expect(await createPlaylist(fetcher, 'Nueva')).toEqual({
      id: 9,
      name: 'Nueva',
    })
  })

  it('is undefined when it cannot be created', async () => {
    expect(await createPlaylist(reply(409), 'Nueva')).toBeUndefined()
  })
})
