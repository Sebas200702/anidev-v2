/**
 * Order of the onboarding steps.
 *
 * @module domains/user/utils/onboarding-steps/util
 */
import { buildOnboardingHref } from '@auth/utils/auth-href'

/** Route names in order; the count shown on every step comes from here. */
const ONBOARDING_STEPS = ['profile', 'taste', 'favorites', 'habits'] as const

export type OnboardingStepName = (typeof ONBOARDING_STEPS)[number]

export interface OnboardingStepLinks {
  /** Position, from 1. */
  number: number
  total: number
  backHref?: string
  nextHref: string
}

/**
 * Places a step in the flow.
 *
 * @param callbackURL - Same-site page opened after the last step
 */
export const getOnboardingStep = (
  step: OnboardingStepName,
  callbackURL: string
): OnboardingStepLinks => {
  const index = ONBOARDING_STEPS.indexOf(step)
  const previous = ONBOARDING_STEPS[index - 1]
  const next = ONBOARDING_STEPS[index + 1]
  return {
    number: index + 1,
    total: ONBOARDING_STEPS.length,
    backHref: previous && buildOnboardingHref(callbackURL, previous),
    nextHref: next ? buildOnboardingHref(callbackURL, next) : callbackURL,
  }
}
