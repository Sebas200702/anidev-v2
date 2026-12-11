/**
 * Per-request order of the home sections below the hero.
 *
 * @module shared/utils/home-sections/util
 */
import { type RandomSource, sampleInOrder, shuffle } from '@utils/random'
import { HOME_SHELF_GROUP } from './constants'
import type { ArrangeableSection } from './types'

/**
 * Shuffles the home sections while keeping the page readable.
 *
 * @remarks
 * Shelves are shuffled and laid down first; the feature blocks (shuffled
 * too) are dropped into random gaps after a shelf, at most one per gap. So
 * the page always opens with cards and two large blocks never touch. When
 * there are more feature blocks than shelves, the leftovers close the page.
 *
 * @param sections - Every section to render, in any order
 * @param random - Uniform source; injectable for tests
 * @returns A new array with the same sections, reordered
 */
export const arrangeHomeSections = <T extends ArrangeableSection>(
  sections: readonly T[],
  random: RandomSource = Math.random
): T[] => {
  const shelves = shuffle(
    sections.filter(({ group }) => group === HOME_SHELF_GROUP),
    random
  )
  const features = shuffle(
    sections.filter(({ group }) => group !== HOME_SHELF_GROUP),
    random
  )

  const gaps = new Set(
    sampleInOrder(
      shelves.map((_, index) => index),
      Math.min(features.length, shelves.length),
      random
    )
  )

  const arranged: T[] = []
  let next = 0
  shelves.forEach((shelf, index) => {
    arranged.push(shelf)
    if (gaps.has(index)) arranged.push(features[next++])
  })
  return [...arranged, ...features.slice(next)]
}
