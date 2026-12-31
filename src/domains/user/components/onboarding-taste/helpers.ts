/**
 * @module domains/user/components/onboarding-taste/helpers
 */
import { clientText } from '@shared/i18n/translate/client'

/** Text of the "Your genres" summary. */
export const describeGenres = (
  names: string[],
  tr: typeof clientText = clientText
) => ({
  count:
    names.length === 0
      ? tr('None yet')
      : tr('{count} selected', { count: names.length }),
  names: names.join(', ') || tr('Choose as many as you want.'),
})
