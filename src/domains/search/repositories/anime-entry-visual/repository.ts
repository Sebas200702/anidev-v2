/**
 * Key visual of each anime entry (S24): the single catalog image sent next to
 * the entry's metadata in the grounded LLM disambiguation.
 *
 * @module domains/search/repositories/anime-entry-visual/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

/** A catalog image picked for an entry. */
export type EntryVisual = { src: string; mediaType: string }

/** Media types that show the entry's artwork, best first. */
export const VISUAL_MEDIA_TYPES = ['poster', 'banner', 'background'] as const

interface Row extends Record<string, unknown> {
  anime_id: number
  src: string
  media_type: string
}

/** Repository of per-entry key visuals. */
export const animeEntryVisualRepository = {
  /**
   * One image per anime in `animeIds`: poster first, then banner, then
   * background; inside a type by `priority` then id. Anime without any of
   * these are absent.
   *
   * @throws {InfraError} On database failure (`ANIME_ENTRY_VISUALS`)
   */
  async pickVisuals(animeIds: number[]): Promise<Map<number, EntryVisual>> {
    if (animeIds.length === 0) return new Map()
    const ranked = sql.join(
      VISUAL_MEDIA_TYPES.map((t, i) => sql`WHEN ${t} THEN ${i}`),
      sql` `
    )
    try {
      const { rows } = await db.execute<Row>(sql`
        SELECT DISTINCT ON (anime_id) anime_id, src, media_type
        FROM anime_media
        WHERE anime_id IN (${sql.join(
          animeIds.map((id) => sql`${id}`),
          sql`, `
        )})
          AND media_type IN (${sql.join(
            VISUAL_MEDIA_TYPES.map((t) => sql`${t}`),
            sql`, `
          )})
        ORDER BY anime_id, CASE media_type ${ranked} END, priority, id`)
      return new Map(
        rows.map((r) => [r.anime_id, { src: r.src, mediaType: r.media_type }])
      )
    } catch (error) {
      throw dbError('ANIME_ENTRY_VISUALS', { count: animeIds.length }, error)
    }
  },
}
