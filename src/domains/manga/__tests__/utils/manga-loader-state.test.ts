/**
 * Unit tests for the chapter loader's pure phase logic.
 *
 * @module domains/manga/__tests__/utils/manga-loader-state
 */
import { describe, expect, it } from 'vitest'
import {
  LOADER_STATUS,
  STILL_LOOKING_AFTER,
  phaseFor,
} from '@manga/components/manga-chapter-list/loader-state'

describe('phaseFor', () => {
  it('searches during the first polls', () => {
    expect(phaseFor({ polls: 0, maxPolls: 10, hasChapters: false })).toBe(
      'searching'
    )
    expect(
      phaseFor({
        polls: STILL_LOOKING_AFTER - 1,
        maxPolls: 10,
        hasChapters: false,
      })
    ).toBe('searching')
  })

  it('switches to still-looking after a few polls', () => {
    expect(
      phaseFor({
        polls: STILL_LOOKING_AFTER,
        maxPolls: 10,
        hasChapters: false,
      })
    ).toBe('still-looking')
  })

  it('gives up once polls are exhausted without chapters', () => {
    expect(phaseFor({ polls: 10, maxPolls: 10, hasChapters: false })).toBe(
      'gave-up'
    )
  })

  it('is done as soon as chapters exist', () => {
    expect(phaseFor({ polls: 10, maxPolls: 10, hasChapters: true })).toBe(
      'done'
    )
  })

  it('has a status line for each live phase', () => {
    expect(LOADER_STATUS.searching).toBe('Searching sources for chapters…')
    expect(LOADER_STATUS['still-looking']).toBe(
      'Still looking — this can take a moment'
    )
  })
})
