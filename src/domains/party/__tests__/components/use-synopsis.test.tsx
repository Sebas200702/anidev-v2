// @vitest-environment happy-dom
import { useSynopsis } from '@party/components/RoomNow/use-synopsis'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'
import type { MediaItem } from '@player/types'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const episode = {
  uid: 'e1',
  kind: 'episode',
  payload: { malId: 5, number: 3 },
} as unknown as MediaItem
const song = { uid: 's', kind: 'music', payload: {} } as unknown as MediaItem

const respond = (value: unknown) =>
  vi.fn().mockResolvedValue({ ok: true, json: async () => value })

afterEach(() => {
  unmountAll()
  vi.unstubAllGlobals()
})

describe('useSynopsis', () => {
  it('reads the synopsis of an episode from its public detail', async () => {
    const fetchMock = respond({ data: { synopsis: 'A bounty hunter.' } })
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useSynopsis(episode))
    await act(async () => {})
    expect(fetchMock.mock.calls[0][0]).toBe('/api/anime/5/episodes/3')
    expect(result.current).toBe('A bounty hunter.')
  })

  it('does not fetch for something that is not an episode', async () => {
    const fetchMock = respond({})
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useSynopsis(song))
    await act(async () => {})
    expect(fetchMock).not.toHaveBeenCalled()
    expect(result.current).toBeNull()
  })

  it('does not fetch without an item', async () => {
    const fetchMock = respond({})
    vi.stubGlobal('fetch', fetchMock)
    renderHook(() => useSynopsis(undefined))
    await act(async () => {})
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['an error answer', vi.fn().mockResolvedValue({ ok: false })],
    ['a missing synopsis', respond({ data: {} })],
    ['a failed request', vi.fn().mockRejectedValue(new Error('down'))],
  ])('stays empty on %s', async (_, fetchMock) => {
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useSynopsis(episode))
    await act(async () => {})
    expect(result.current).toBeNull()
  })

  it('aborts the request when it unmounts', async () => {
    const fetchMock = vi.fn().mockReturnValue(new Promise(() => {}))
    vi.stubGlobal('fetch', fetchMock)
    const { unmount } = renderHook(() => useSynopsis(episode))
    const { signal } = fetchMock.mock.calls[0][1] as { signal: AbortSignal }
    expect(signal.aborted).toBe(false)
    unmount()
    expect(signal.aborted).toBe(true)
  })
})
