// @vitest-environment happy-dom
import { useRoomRows } from '@party/components/RoomQueue/use-room-rows'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createItem,
  createMember,
  render,
  setLiveRoom,
  setRoom,
} from './room-test-support'

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))

afterEach(unmountAll)

const html = (node: ReactNode) => render(<span>{node}</span>).innerHTML

const items = {
  a: createItem('a', { addedBy: 'noa' }),
  b: createItem('b', { addedBy: 'me' }),
  c: createItem('c'),
}
const playback = (uid: string, status: 'playing' | 'paused' = 'playing') => ({
  uid,
  status,
  positionAt: { position: 1, wallClock: 1 },
  rate: 1,
})

describe('useRoomRows', () => {
  it('splits the queue around what plays and dims what was played', () => {
    setLiveRoom({ items, order: ['a', 'b', 'c'], playback: playback('b') })
    const { result } = renderHook(useRoomRows)
    expect(result.current.current?.uid).toBe('b')
    expect(result.current.current?.isCurrent).toBe(true)
    expect(result.current.played.map((r) => r.uid)).toEqual(['a'])
    expect(result.current.played[0].isHistory).toBe(true)
    expect(result.current.upcoming.map((r) => r.uid)).toEqual(['c'])
  })

  it('has everything upcoming and nothing current when nothing plays', () => {
    setLiveRoom({ items, order: ['a', 'b'], playback: null })
    const { result } = renderHook(useRoomRows)
    expect(result.current.current).toBeUndefined()
    expect(result.current.upcoming).toEqual([])
    expect(result.current.played.map((r) => r.uid)).toEqual(['a', 'b'])
  })

  it('adds an equalizer to the current row only while it plays', () => {
    setLiveRoom({ items, order: ['a'], playback: playback('a') })
    const { result } = renderHook(useRoomRows)
    expect(html(result.current.current?.badge)).toContain('party-eq')
    setLiveRoom({ items, order: ['a'], playback: playback('a', 'paused') })
    expect(html(result.current.current?.badge)).not.toContain('party-eq')
  })

  it('says who added a row in its meta line, as "you" for oneself', () => {
    setLiveRoom({
      items,
      order: ['a', 'b', 'c'],
      playback: playback('a'),
      members: [createMember('noa', { name: 'Noa' }), createMember('me')],
    })
    const { result } = renderHook(useRoomRows)
    const [b, c] = result.current.upcoming
    expect(b.label).toMatch(/ · Added by you$/)
    expect(c.label).not.toContain('Added by')
    expect(result.current.current?.label).toMatch(/ · Added by Noa$/)
  })

  it('links a song to its page from its row, and nothing else', () => {
    setLiveRoom({
      items: {
        s: createItem('s', {
          kind: 'music',
          resourceId: 'music:7',
          payload: { musicId: 7 } as never,
        }),
        t: createItem('t'),
      },
      order: ['s', 't'],
      playback: null,
    })
    const { result } = renderHook(useRoomRows)
    const [song, trailer] = result.current.played
    expect(html(song.badge)).toContain('Open its page')
    expect(html(song.badge)).toContain('href="/music/7')
    expect(trailer.badge).toBeUndefined()
  })

  it('is empty without a room', () => {
    setRoom()
    const { result } = renderHook(useRoomRows)
    expect(result.current).toEqual({
      current: undefined,
      upcoming: [],
      played: [],
    })
  })
})
