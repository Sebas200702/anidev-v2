import { describe, expect, it } from 'vitest'
import { getOnboardingStep } from '@user/utils/onboarding-steps'

describe('getOnboardingStep', () => {
  it('links each step to the ones around it and keeps the destination', () => {
    expect(getOnboardingStep('profile', '/music')).toEqual({
      number: 1,
      total: 4,
      backHref: undefined,
      nextHref: '/onboarding/taste?callbackURL=%2Fmusic',
    })
    expect(getOnboardingStep('habits', '/music')).toEqual({
      number: 4,
      total: 4,
      backHref: '/onboarding/favorites?callbackURL=%2Fmusic',
      nextHref: '/music',
    })
  })
})
