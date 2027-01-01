/**
 * Loads the TV page of a person, a character or a company.
 *
 * @module domains/tv/services/tv-entity/service
 * @remarks
 * All of them share one page: a portrait, a text and rows of what they are in.
 */
import type { Locale } from '@shared/i18n/locales'
import type { TvRailData } from '@tv/utils/card-data'
import type { TvEntityKind } from '@tv/utils/tv-href'
import { loadArtist, loadMagazine, loadStudio } from './companies'
import { loadCharacter, loadPerson } from './people'

export interface TvEntity {
  name: string
  imageUrl?: string
  backdropUrl?: string
  about: string | null
  /** Short facts, already in the language of the page. */
  facts: string[]
  /** Rows that have cards. */
  rails: TvRailData[]
}

const LOADERS: Record<
  TvEntityKind,
  (id: number, locale?: Locale) => Promise<TvEntity>
> = {
  character: loadCharacter,
  staff: loadPerson,
  studio: loadStudio,
  artist: loadArtist,
  magazine: loadMagazine,
}

const isMissing = (error: unknown): boolean =>
  String((error as { code?: unknown } | null)?.code).endsWith('_NOT_FOUND')

export const tvEntityService = {
  /**
   * @returns `null` when the catalog has no such entry
   * @throws {InfraError} When the catalog cannot be read
   */
  async get(
    kind: TvEntityKind,
    id: number,
    locale?: Locale
  ): Promise<TvEntity | null> {
    try {
      const entity = await LOADERS[kind](id, locale)
      return {
        ...entity,
        rails: entity.rails.filter(({ items }) => items.length > 0),
      }
    } catch (error) {
      if (isMissing(error)) return null
      throw error
    }
  },
}
