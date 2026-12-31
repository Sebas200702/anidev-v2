/**
 * @module domains/user/components/onboarding-favorites/helpers
 */
import { clientText } from '@shared/i18n/translate/client'
import type { FavoriteItem, FavoriteType } from '@user/mappers/favorite-item'

/** Splits `<type>:<id>` keys into the ids of each list, in order. */
export const groupKeys = (
  keys: Iterable<string>
): Record<FavoriteType, number[]> => {
  const lists: Record<FavoriteType, number[]> = {
    anime: [],
    manga: [],
    music: [],
  }
  for (const key of keys) {
    const [type, id] = key.split(':')
    lists[type as FavoriteType].push(Number(id))
  }
  return lists
}

/** Format names on a card; anything else is a title or a year. */
const TYPES = new Set([
  'Movie',
  'Special',
  'TV Special',
  'Music',
  'Novel',
  'Light Novel',
  'One-shot',
])

/** Text at the end of the "Your favorites" heading. */
export const describeCount = (
  count: number,
  tr: typeof clientText = clientText
) => (count === 0 ? tr('None yet') : tr('{count} picked', { count }))

/**
 * The line under a card's title: who performs a song, else the facts of the
 * work without its episode or chapter count.
 */
export const getCardLine = (
  { artist, meta }: Pick<FavoriteItem, 'artist' | 'meta'>,
  tr: typeof clientText = clientText
): string =>
  artist ||
  meta
    .replace(/(^| · )\d+ (EP|CH)$/, '')
    .split(' · ')
    .map((part) => (TYPES.has(part) ? tr(part) : part))
    .join(' · ')
