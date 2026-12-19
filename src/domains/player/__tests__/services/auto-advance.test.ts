/**
 * @module domains/player/__tests__/services/auto-advance
 */
import { DEFAULT_PREFS } from '@player/constants'
import { canAdvanceByItself } from '@player/services/coordinator/auto-advance'
import { makeItem } from '@player/__tests__/helpers/queue'
import { describe, expect, it } from 'vitest'

const without = (kind: 'music') => ({
  ...DEFAULT_PREFS,
  queue: {
    ...DEFAULT_PREFS.queue,
    autoNext: DEFAULT_PREFS.queue.autoNext.filter((item) => item !== kind),
  },
})

describe('canAdvanceByItself', () => {
  it('lets a song go on to the next by default', () =>
    expect(canAdvanceByItself(makeItem('a'), DEFAULT_PREFS)).toBe(true))
  it('stops after a song when songs do not go on', () =>
    expect(canAdvanceByItself(makeItem('a'), without('music'))).toBe(false))
  it('never advances an item that does not advance by itself', () => {
    const chapter = {
      ...makeItem('a'),
      transition: { crossfadeSeconds: 0, autoAdvance: false },
    }
    expect(canAdvanceByItself(chapter, DEFAULT_PREFS)).toBe(false)
  })
})
