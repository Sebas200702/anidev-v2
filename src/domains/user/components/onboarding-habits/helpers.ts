/**
 * @module domains/user/components/onboarding-habits/helpers
 */
import type { Habits } from './types'

const FAN_LEVELS: Record<NonNullable<Habits['fanaticLevel']>, string> = {
  low: 'Casual fan',
  medium: 'Regular fan',
  high: 'Superfan',
}
const FORMATS: Record<NonNullable<Habits['preferredFormat']>, string> = {
  tv: 'TV series',
  movie: 'Movies',
  ova: 'OVA',
  ona: 'Web series',
  special: 'Specials',
  music: 'Music videos',
}

/** Line under the name: `Watches weekly · Superfan · TV series`. */
export const describeHabits = ({
  frequency,
  fanaticLevel,
  preferredFormat,
}: Habits): string =>
  [
    frequency && `Watches ${frequency}`,
    fanaticLevel && FAN_LEVELS[fanaticLevel],
    preferredFormat && FORMATS[preferredFormat],
  ]
    .filter(Boolean)
    .join(' · ')
