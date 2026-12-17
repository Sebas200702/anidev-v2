import { describe, expect, it } from 'vitest'
import { getOnboardingStep } from '@user/utils/onboarding-steps'

describe('getOnboardingStep', () => {
  it('links each step to the ones around it and keeps the destination', () => {
    expect(getOnboardingStep('profile', '/music')).toEqual({
      number: 1,
      total: 5,
      backHref: undefined,
      nextHref: '/onboarding/taste?callbackURL=%2Fmusic',
    })
    expect(getOnboardingStep('theme', '/music')).toEqual({
      number: 5,
      total: 5,
      backHref: '/onboarding/habits?callbackURL=%2Fmusic',
      nextHref: '/onboarding/verify-email?callbackURL=%2Fmusic',
    })
  })
})
