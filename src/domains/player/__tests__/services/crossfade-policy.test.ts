/**
 * Unit tests for the pure crossfade and preload decisions.
 *
 * @module domains/player/__tests__/services/crossfade-policy
 */
import {
  fitFadeSeconds,
  getCrossfadeSeconds,
  shouldCrossfade,
  shouldPreload,
} from '@player/services/coordinator'
import { canSpareLine } from '@player/services/coordinator/preload'
import { describe, expect, it } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const episode = { ...makeItem('e'), kind: 'episode' } as never

describe('getCrossfadeSeconds', () => {
  it('uses the preference between two music items', () => {
    expect(getCrossfadeSeconds(6, makeItem('a'), makeItem('b'))).toBe(6)
  })

  it('is zero when either side is not music or nothing follows', () => {
    expect(getCrossfadeSeconds(6, makeItem('a'), episode)).toBe(0)
    expect(getCrossfadeSeconds(6, episode, makeItem('b'))).toBe(0)
    expect(getCrossfadeSeconds(6, makeItem('a'), undefined)).toBe(0)
  })

  it('is zero when the current item does not allow auto advance', () => {
    const manual = {
      ...makeItem('a'),
      transition: { crossfadeSeconds: 0, autoAdvance: false },
    }
    expect(getCrossfadeSeconds(6, manual, makeItem('b'))).toBe(0)
  })
})

describe('shouldCrossfade', () => {
  it('starts once the remaining time reaches the crossfade length', () => {
    expect(shouldCrossfade(190, 200, 6)).toBe(false)
    expect(shouldCrossfade(194, 200, 6)).toBe(true)
  })

  it('never starts without a crossfade, a duration or past the end', () => {
    expect(shouldCrossfade(199, 200, 0)).toBe(false)
    expect(shouldCrossfade(10, 0, 6)).toBe(false)
    expect(shouldCrossfade(200, 200, 6)).toBe(false)
  })

  it('needs the track to be longer than twice the crossfade', () => {
    expect(shouldCrossfade(3, 10, 6)).toBe(false)
  })
})

describe('shouldPreload window', () => {
  it('widens with the crossfade: max(crossfade + 10 s, 20 s)', () => {
    expect(shouldPreload(170, 200, 0)).toBe(false)
    expect(shouldPreload(185, 200, 0)).toBe(true)
    expect(shouldPreload(165, 200, 12)).toBe(false)
    expect(shouldPreload(179, 200, 12)).toBe(true)
  })
})

describe('canSpareLine', () => {
  it('needs the song to be well ahead, or already whole', () => {
    const at = (position: number, buffered: number) =>
      canSpareLine({ position, buffered, duration: 90 })
    expect(at(0, 90)).toBe(false)
    expect(at(20, 24)).toBe(false)
    expect(at(20, 31)).toBe(true)
    expect(at(85, 90)).toBe(true)
  })
})

describe('fitFadeSeconds', () => {
  it('keeps the full fade when the outgoing track has time left', () => {
    expect(fitFadeSeconds(6, 80, 92)).toBe(6)
  })
  it('shortens the fade to what is left when the next track started late', () => {
    expect(fitFadeSeconds(6, 90.4, 92)).toBeCloseTo(1.6)
  })
  it('never fades shorter than half a second, nor on an unknown length', () => {
    expect(fitFadeSeconds(6, 92, 92)).toBe(0.5)
    expect(fitFadeSeconds(6, 10, Number.NaN)).toBe(6)
  })
})
