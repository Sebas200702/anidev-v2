/**
 * The fixed order of the home sections below the hero.
 *
 * @module domains/search/utils/home-order/util
 */
import { type RandomSource, shuffle } from '@utils/random'

/** Places of the order; `shelf` takes whichever shelf the draw put next. */
const PLAN = ['shelf', 'spotlight', 'shelf', 'banner', 'dossier'] as const

/** Sections that sit above Discord when there is no Trending now. */
const ABOVE_DISCORD = 4

/**
 * Orders the home: a shelf, Spotlight, a shelf, Recommended, Trending now and
 * the other shelves. Only which shelf takes each place is drawn; a missing
 * block leaves its place empty.
 *
 * @param sections - Every section found, in any order
 * @param random - Uniform source; injectable for tests
 */
export const arrangeHomeOrder = <T extends { group: string }>(
  sections: readonly T[],
  random: RandomSource = Math.random
): T[] => {
  const shelves = shuffle(
    sections.filter(({ group }) => group === 'shelf'),
    random
  )
  const planned = PLAN.map((place) =>
    place === 'shelf'
      ? shelves.shift()
      : sections.find(({ group }) => group === place)
  ).filter((section) => section !== undefined)
  return [...planned, ...shelves]
}

/** Index of the section the Discord invite goes before (the length: last). */
export const getDiscordSlot = (
  sections: readonly { group: string }[]
): number => {
  const trending = sections.findIndex(({ group }) => group === 'dossier')
  return trending < 0 ? Math.min(sections.length, ABOVE_DISCORD) : trending
}
