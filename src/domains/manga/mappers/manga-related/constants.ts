/**
 * Constants of the printed-media relations mapper.
 *
 * @module domains/manga/mappers/manga-related/constants
 */

/** Relation types in display order: closest to the work first. */
export const MANGA_RELATION_ORDER = [
  'Adaptation',
  'Prequel',
  'Sequel',
  'Parent Story',
  'Full Story',
  'Side Story',
  'Spin-off',
  'Alternative Version',
  'Alternative Setting',
  'Summary',
  'Character',
  'Other',
] as const

/** Tokens too common in titles to prove two titles name the same franchise. */
export const TITLE_STOP_WORDS: ReadonlySet<string> = new Set([
  'the',
  'and',
  'for',
  'story',
  'series',
  'special',
  'chapter',
  'volume',
  'side',
  'part',
])

/** Shortest token that counts as a franchise word. */
export const MIN_TITLE_TOKEN_LENGTH = 3

/**
 * Relation types under which scraped anime ids show up (measured on the
 * catalog: ~2,900 of the `Other` and ~600 of the `Alternative Version` rows
 * with an anime-id collision match the anime, against fewer than 30 across
 * every other type). Under any other type a manga that matches nothing is
 * still a real relation.
 */
export const ANIME_PRONE_RELATIONS: ReadonlySet<string> = new Set([
  'Other',
  'Alternative Version',
])
