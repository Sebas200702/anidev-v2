/**
 * Data access for the quick-search preview panel.
 *
 * @module domains/search/repositories/search-preview/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import type { SQL } from 'drizzle-orm'
import { magazinePreviewSql, studioPreviewSql } from './sql-companies'
import { animePreviewSql, mangaPreviewSql, musicPreviewSql } from './sql-media'
import {
  artistPreviewSql,
  characterPreviewSql,
  staffPreviewSql,
} from './sql-people'
import type {
  PreviewRowByType,
  SearchPreviewType,
} from '@search/types/search-preview-repository-types'

const QUERIES: Record<SearchPreviewType, (id: number) => SQL> = {
  anime: animePreviewSql,
  manga: mangaPreviewSql,
  music: musicPreviewSql,
  characters: characterPreviewSql,
  artists: artistPreviewSql,
  staff: staffPreviewSql,
  studios: studioPreviewSql,
  magazines: magazinePreviewSql,
}

/**
 * Repository of the per-catalog preview extras.
 *
 * @remarks One query per preview: every list (genres, cast, songs, works) is
 * aggregated to JSON inside it.
 */
export const searchPreviewRepository = {
  /**
   * Raw preview row of one record.
   *
   * @param type - Catalog of the record
   * @param id - MAL id (`music.id` / `artist.id` for music and artists)
   * @returns The row, or `undefined` when missing or behind an adult floor
   * @throws {InfraError} On database failure (`[SEARCH_PREVIEW]`)
   */
  async getPreviewRow<Type extends SearchPreviewType>(
    type: Type,
    id: number
  ): Promise<PreviewRowByType[Type] | undefined> {
    return wrapDb('[SEARCH_PREVIEW]', { type, id }, async () => {
      const { rows } = await db.execute<PreviewRowByType[Type]>(
        QUERIES[type](id)
      )
      return rows[0] as PreviewRowByType[Type] | undefined
    })
  },
}
