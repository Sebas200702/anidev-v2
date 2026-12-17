/**
 * Links to the sign-in and registration pages that remember where to go next.
 *
 * @module domains/auth/utils/auth-href/util
 */

/** The two credential pages. */
export type AuthPath = '/login' | '/register'

const HOME_PATH = '/'
const ONBOARDING_PATH = '/onboarding'
const GOOGLE_SIGN_IN_PATH = '/api/auth/sign-in/google'

/**
 * Builds a link to a credential page.
 *
 * @param path - Page to open
 * @param callbackURL - Same-site path to return to; the home page is implied
 *
 * @example
 * ```typescript
 * buildAuthHref('/login', '/music') // '/login?callbackURL=%2Fmusic'
 * ```
 */
export const buildAuthHref = (path: AuthPath, callbackURL: string): string =>
  callbackURL === HOME_PATH
    ? path
    : `${path}?${new URLSearchParams({ callbackURL })}`

/**
 * Builds the link every sign-in lands on. The route sends a finished profile
 * straight to `callbackURL` and anyone else through the onboarding first.
 */
export const buildOnboardingHref = (
  callbackURL: string,
  step?: string
): string => {
  const path = step ? `${ONBOARDING_PATH}/${step}` : ONBOARDING_PATH
  return callbackURL === HOME_PATH
    ? path
    : `${path}?${new URLSearchParams({ callbackURL })}`
}

/**
 * Builds the link that starts Google sign-in from a credential page. A failed
 * attempt returns to that same page, which explains it.
 */
export const buildGoogleHref = (path: AuthPath, callbackURL: string): string =>
  `${GOOGLE_SIGN_IN_PATH}?${new URLSearchParams({
    callbackURL: buildOnboardingHref(callbackURL),
    errorCallbackURL: buildAuthHref(path, callbackURL),
  })}`
