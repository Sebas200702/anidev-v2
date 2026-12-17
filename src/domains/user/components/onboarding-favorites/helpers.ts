/**
 * @module domains/user/components/onboarding-favorites/helpers
 */
import type { FavoriteType } from '@user/mappers/favorite-item'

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

/** Text at the end of the "Your favorites" heading. */
export const describeCount = (count: number) =>
  count === 0 ? 'None yet' : `${count} picked`
