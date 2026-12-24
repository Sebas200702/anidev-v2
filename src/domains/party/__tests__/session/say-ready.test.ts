/**
 * @module domains/party/__tests__/session/say-ready.test
 */
import { isVersionSettled, readyUid } from '@party/session/say-ready'
import type { PlaybackState } from '@player/types'
import { describe, expect, it } from 'vitest'
import { createItem, createRoom } from './support'

const at = { position: 0, wallClock: 0 }
const room = (status: string) => ({
  playback: { uid: 'a', status, positionAt: at, rate: 1 },
})
const here = (change: Partial<PlaybackState> = {}): PlaybackState => ({
  uid: 'a',
  status: 'paused',
  positionAt: at,
  rate: 1,
  isLoading: false,
  ...change,
})

describe('readyUid', () => {
  it('reports what is loaded and waiting', () => {
    expect(readyUid(room('loading'), here())).toBe('a')
  })

  it('has nothing to say while loading, after a failure or once it plays', () => {
    const waiting = room('loading')
    expect(readyUid(waiting, here({ isLoading: true }))).toBeUndefined()
    expect(readyUid(waiting, here({ isLoading: undefined }))).toBeUndefined()
    expect(readyUid(waiting, here({ status: 'error' }))).toBeUndefined()
    expect(readyUid(waiting, here({ uid: 'b' }))).toBeUndefined()
    expect(readyUid(room('playing'), here())).toBeUndefined()
  })
})

describe('isVersionSettled', () => {
  const episode = (userId: string, seconds?: number) =>
    createRoom({
      userId,
      items: { a: createItem('a', { kind: 'episode' }) },
      playback: {
        uid: 'a',
        status: 'loading',
        positionAt: at,
        rate: 1,
        ...(seconds && { version: { key: 'sub:en', seconds } }),
      },
    })
  const cut = { uid: 'a', key: 'dub:es', seconds: 1402, isApart: false }

  it("holds the host until theirs is the room's", () => {
    expect(isVersionSettled(episode('ari'), cut)).toBe(false)
    expect(isVersionSettled(episode('me'), cut)).toBe(true)
    expect(isVersionSettled(episode('ari', 1402), cut)).toBe(true)
  })

  it('holds who is still on another cut, not who has no other', () => {
    expect(isVersionSettled(episode('me', 1423), cut)).toBe(false)
    expect(isVersionSettled(episode('me', 1423), null)).toBe(false)
    expect(
      isVersionSettled(episode('me', 1423), { ...cut, isApart: true })
    ).toBe(true)
  })

  it('has nothing to wait for in a song or a trailer', () => {
    expect(isVersionSettled(createRoom({ userId: 'ari' }), null)).toBe(true)
  })
})
