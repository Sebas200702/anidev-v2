/**
 * Which work each section draws, so neighbours differ.
 *
 * @module domains/search/components/welcome/cast
 */
import type { WelcomeWork } from '@search/types'

/** Volumes on the reader's shelf. */
const VOLUMES = 5

/**
 * @param works - The pool, already in this render's order; the first three
 * are the opening's
 * @returns A work per section, wrapping around a short pool, or `null`
 */
export const toCast = (works: WelcomeWork[]) => {
  if (works.length === 0) return null
  const at = (index: number) => works[index % works.length]
  const volumes = Array.from(
    { length: Math.min(VOLUMES, works.length) },
    (_, index) => at(index + 3).manga
  )
  return {
    catalog: at(3),
    cover: at(4),
    read: at(5),
    languages: at(6),
    party: at(7),
    shot: at(8),
    found: at(4),
    closing: at(5),
    volumes,
  }
}
