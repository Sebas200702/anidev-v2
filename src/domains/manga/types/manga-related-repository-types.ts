/**
 * Row types of the printed-media relations repository.
 *
 * @module domains/manga/repositories/manga-related/types
 */
import type { MangaDB } from '@manga/types'

/**
 * One `manga_relation` row with its target in the `manga` table and, when
 * the same numeric id also exists in `anime`, that anime's titles.
 */
export interface MangaRelationRow {
  relationType: string
  /** The row of `manga` holding the target id. */
  target: MangaDB
  /** The manga target is an adult work (`Hentai`, `Erotica`). */
  isAdult: boolean
  /** Titles of the `anime` row with the same id, `null` without one. */
  anime: { title: string; titleEnglish: string | null } | null
}
