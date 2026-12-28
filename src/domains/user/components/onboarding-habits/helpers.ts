/**
 * @module domains/user/components/onboarding-habits/helpers
 */
import { clientText } from '@shared/i18n/translate/client'
import type { Habits } from './types'

const FAN_LEVELS: Record<NonNullable<Habits['fanaticLevel']>, string> = {
  low: 'Casual',
  medium: 'Regular',
  high: 'Superfan',
}
const FORMATS: Record<NonNullable<Habits['preferredFormat']>, string> = {
  tv: 'TV',
  movie: 'Movies',
  ova: 'OVA',
  ona: 'Web',
  special: 'Specials',
  music: 'Music',
}

/** Line under the name: `Watches weekly · Superfan · TV`. */
export const describeHabits = (
  { frequency, fanaticLevel, preferredFormat }: Habits,
  tr: typeof clientText = clientText
): string =>
  [
    frequency && tr(`Watches ${frequency}`),
    fanaticLevel && tr(FAN_LEVELS[fanaticLevel]),
    preferredFormat && tr(FORMATS[preferredFormat]),
  ]
    .filter(Boolean)
    .join(' · ')
