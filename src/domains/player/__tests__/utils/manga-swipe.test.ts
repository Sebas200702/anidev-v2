/**
 * Swipe-to-turn decision of the paged manga reader.
 *
 * @module domains/player/__tests__/utils/manga-swipe
 */
import { SWIPE_TURN_PX, resolveSwipe } from '@player/utils/manga-swipe'
import { describe, expect, it } from 'vitest'

describe('resolveSwipe', () => {
  it('turns forward on a left swipe in LTR and back on a right swipe', () => {
    expect(resolveSwipe(-SWIPE_TURN_PX - 10, 4, 'ltr')).toBe('next')
    expect(resolveSwipe(SWIPE_TURN_PX + 10, -4, 'ltr')).toBe('previous')
  })

  it('flips the directions for RTL', () => {
    expect(resolveSwipe(-SWIPE_TURN_PX - 10, 0, 'rtl')).toBe('previous')
    expect(resolveSwipe(SWIPE_TURN_PX + 10, 0, 'rtl')).toBe('next')
  })

  it('ignores travel under the threshold', () => {
    expect(resolveSwipe(-(SWIPE_TURN_PX - 1), 0, 'ltr')).toBeNull()
  })

  it('ignores vertical-dominant movement', () => {
    expect(resolveSwipe(-80, 90, 'ltr')).toBeNull()
    expect(resolveSwipe(-80, 70, 'ltr')).toBeNull()
  })

  it('never turns in vertical reading direction', () => {
    expect(resolveSwipe(-200, 0, 'vertical')).toBeNull()
  })
})
