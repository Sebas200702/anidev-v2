/**
 * Alignment of two cue lists of an episode.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it } from 'vitest'
import {
  alignCues,
  isSameEpisode,
  shiftAt,
} from '@player/engines/episode/cue-align'
import { cueStarts } from '@player/__tests__/support/cue-lists'

const reference = cueStarts(11)

/** The reference as another cut would time it: `reference = result + shift`. */
const recut = (shift: (at: number) => number) =>
  reference.map((at) => at - shift(at)).filter((at) => at >= 0)

describe('alignCues', () => {
  it.each([16.4, -7.1, 0])('finds a constant shift of %s s', (shift) => {
    const found = alignCues(
      reference,
      recut(() => shift)
    )
    expect(found.kind).toBe('constant')
    expect(found.kind === 'constant' && found.shift).toBeCloseTo(shift, 1)
  })

  it('finds the stretches of a shift that changes along the episode', () => {
    const candidate = recut((at) => (at < 600 ? 0.9 : -7.1))
    const found = alignCues(reference, candidate)
    expect(found.kind).toBe('piecewise')
    expect(shiftAt(found, 100)).toBeCloseTo(0.9, 1)
    expect(shiftAt(found, 560)).toBeCloseTo(0.9, 1)
    expect(shiftAt(found, 660)).toBeCloseTo(-7.1, 1)
    expect(shiftAt(found, 1300)).toBeCloseTo(-7.1, 1)
  })

  it('calls the cues of another episode different', () => {
    expect(alignCues(reference, cueStarts(97))).toEqual({ kind: 'different' })
  })

  it('calls an empty list different', () => {
    expect(alignCues(reference, [])).toEqual({ kind: 'different' })
  })
})

describe('shiftAt', () => {
  it('has no shift for another episode', () => {
    expect(shiftAt({ kind: 'different' }, 10)).toBeNull()
  })

  it('takes the stretch holding the time', () => {
    const alignment = {
      kind: 'piecewise' as const,
      stretches: [
        { from: 0, shift: 1 },
        { from: 300, shift: -2 },
      ],
    }
    expect([0, 299.9, 300, 900].map((at) => shiftAt(alignment, at))).toEqual([
      1, 1, -2, -2,
    ])
  })
})

describe('isSameEpisode', () => {
  it('tells another episode from one with no reliable fit', () => {
    const other = cueStarts(97)
    const partly = [
      ...reference.filter((at) => at < 300),
      ...other.filter((at) => at >= 300),
    ]
    expect(isSameEpisode(reference, other)).toBe(false)
    expect(isSameEpisode(reference, partly)).toBe(true)
  })
})
