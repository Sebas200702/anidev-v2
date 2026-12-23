/**
 * @module domains/party/__tests__/session/say-ready.test
 */
import { readyUid } from '@party/session/say-ready'
import type { PlaybackState } from '@player/types'
import { describe, expect, it } from 'vitest'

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
