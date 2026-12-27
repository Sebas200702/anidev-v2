/**
 * What the catalog holds of a story's work, as the reader may consult it.
 *
 * @module domains/news/mappers/catalog-entry/mapper
 */
import type { CatalogEntry } from '@ai/tools'
import type { CatalogContext, CatalogSeason } from '@news/utils/story-input'

const MAX_CAST = 12

const seasonText = ({ title, from, episodes }: CatalogSeason) =>
  [title, from, episodes && `${episodes} episodes`].filter(Boolean).join(', ')

export const toCatalogEntry = ({
  name,
  format,
  studios,
  previous,
  announced,
  staff,
  holds,
}: CatalogContext): CatalogEntry => ({
  title: name,
  format,
  status: holds.status,
  studio: studios,
  seasons: previous.map(seasonText),
  upcoming: announced && seasonText(announced),
  staff: staff.map(({ role, name: person }) => `${person}, ${role}`),
  cast: holds.cast.slice(0, MAX_CAST),
})
