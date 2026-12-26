/**
 * @module domains/user/components/onboarding-taste/helpers
 */

/** Text of the "Your genres" summary. */
export const describeGenres = (names: string[]) => ({
  count: names.length === 0 ? 'None yet' : `${names.length} selected`,
  names: names.join(', ') || 'Choose as many as you want.',
})
