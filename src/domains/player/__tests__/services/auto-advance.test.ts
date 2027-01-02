import { afterEach, describe, expect, it } from 'vitest'

import { canAdvanceByItself } from '@player/services/coordinator/auto-advance'
import { claimEnd } from '@player/services/end-claim'
import type { MediaItem, PlayerPrefs, QueueState } from '@player/types'

const item = (uid: string, kind: string) =>
  ({
    uid,
    kind,
    transition: { autoAdvance: kind === 'music' },
  }) as unknown as MediaItem
const queueOf = (...list: MediaItem[]) =>
  ({
    items: Object.fromEntries(list.map((one) => [one.uid, one])),
    playOrder: list.map((one) => one.uid),
    cursor: 0,
    history: [],
    repeat: 'off',
  }) as unknown as QueueState
const prefs = (...autoNext: string[]) =>
  ({ queue: { autoNext } }) as unknown as PlayerPrefs
const all = prefs('episode', 'manga', 'music')
const ends = (kind: string, next?: string, chosen = all) => {
  const now = item('a', kind)
  const queue = next ? queueOf(now, item('b', next)) : queueOf(now)
  return canAdvanceByItself(now, chosen, queue)
}

describe('going on to what is queued', () => {
  let release: (() => void) | undefined
  afterEach(() => release?.())

  it('happens from every kind to every kind', () => {
    for (const now of ['episode', 'manga', 'music'])
      for (const next of ['episode', 'manga', 'music'])
        expect(ends(now, next)).toBe(true)
  })

  it('does not happen when the viewer turned it off for that kind', () => {
    expect(ends('manga', 'music', prefs('episode'))).toBe(false)
    expect(ends('episode', 'music', prefs('manga'))).toBe(false)
  })

  it('leaves an episode or chapter with nothing queued where it is', () => {
    expect(ends('episode')).toBe(false)
    expect(ends('manga')).toBe(false)
  })

  it('leaves an episode to the next card while one is on screen', () => {
    release = claimEnd()

    expect(ends('episode', 'music')).toBe(false)
    expect(ends('manga', 'music')).toBe(true)
  })
})
