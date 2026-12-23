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

  it('labels who added a row, as "you" for oneself', () => {
    setLiveRoom({
      items,
      order: ['a', 'b', 'c'],
      playback: playback('a'),
      members: [createMember('noa', { name: 'Noa' }), createMember('me')],
    })
    const { result } = renderHook(useRoomRows)
    const [b, c] = result.current.upcoming
    expect(html(b.badge)).toContain('Added by you')
    expect(c.badge).toBeUndefined()
    expect(html(result.current.current?.badge)).toContain('Added by Noa')
  })

  it('tells people who cannot take anything out which rows are theirs', () => {
    setLiveRoom({
      items,
      order: ['a', 'b'],
      playback: playback('a'),
      members: [createMember('noa'), createMember('me')],
    })
    const { result } = renderHook(useRoomRows)
    expect(result.current.upcoming[0].label).toMatch(/ · ADDED BY YOU$/)
    setLiveRoom({
      items,
      order: ['a', 'b'],
      playback: playback('a'),
      members: [createMember('noa'), createMember('me', { role: 'host' })],
    })
    expect(result.current.upcoming[0].label).not.toContain('ADDED BY YOU')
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
