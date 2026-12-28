/**
 * Which work each section draws, so neighbours differ.
 *
 * @module domains/search/components/welcome/cast
 */
import type { WelcomeWork } from '@search/types'

/** Covers in the reader's collage, and in the languages section. */
const READ_COVERS = 5
const LANGUAGE_COVERS = 2

/**
 * @param works - The pool, already in this render's order; the first three
 * are the opening's
 * @returns A work per section, wrapping around a short pool, or `null`. The
 * manga covers never repeat between the collage and the languages section
 */
export const toCast = (works: WelcomeWork[]) => {
  if (works.length === 0) return null
  const at = (index: number) => works[index % works.length]
  // Keyed by cover: two anime can come from the same manga.
  const covers = [
    ...new Map(
      works.map((_, index) => {
        const { manga } = at(index + 5)
        return [manga.coverUrl, manga]
      })
    ).values(),
  ]
  return {
    catalog: at(3),
    cover: at(4),
    read: at(5),
    languages: at(6),
    party: at(7),
    shot: at(8),
    found: at(4),
    closing: at(5),
    readCovers: covers.slice(0, READ_COVERS),
    languageCovers: covers.slice(READ_COVERS, READ_COVERS + LANGUAGE_COVERS),
  }
}
