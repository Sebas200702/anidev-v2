/**
 * Unit tests for the autoplay activation check.
 *
 * @module domains/player/__tests__/utils/preview-activation
 */
import { hasUserActivation } from '@player/services/preview'
import { describe, expect, it } from 'vitest'

describe('hasUserActivation', () => {
  it('trusts the browser when it reports activation', () => {
    expect(
      hasUserActivation({ userActivation: { hasBeenActive: true } }, false)
    ).toBe(true)
    expect(
      hasUserActivation({ userActivation: { hasBeenActive: false } }, true)
    ).toBe(false)
  })

  it('falls back to a seen gesture without the API', () => {
    expect(hasUserActivation({}, false)).toBe(false)
    expect(hasUserActivation({}, true)).toBe(true)
    expect(hasUserActivation(undefined, true)).toBe(true)
  })
})
