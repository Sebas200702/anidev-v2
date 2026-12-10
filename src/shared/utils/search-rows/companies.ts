/**
 * Row mappers for companies: anime studios/producers and manga magazines.
 *
 * @module shared/utils/search-rows/companies
 * @remarks
 * MAL reuses one numeric id for an anime company and a manga magazine, so
 * the API splits them into two catalogs; each row links to its own medium.
 */
import { buildFullSearchHref, isRaw, joinMeta, positive, text } from './guards'
import type { Raw } from './guards'
import type { QuickSearchRow } from './types'

const count = (value: unknown, unit: string) => {
  const amount = positive(value)
  return amount === undefined
    ? undefined
    : `${amount.toLocaleString('en-US')} ${unit}`
}

const upper = (value: unknown) =>
  text(value).replaceAll('_', ' ').replaceAll('-', ' ').toUpperCase() ||
  undefined

/**
 * Studio row: role tag, founding year and title count; links to the
 * studio's anime.
 *
 * @returns `null` when the card has no name or MAL id
 */
export const toStudioRow = (raw: Raw): QuickSearchRow | null => {
  const name = text(raw.name)
  if (!name || typeof raw.malId !== 'number') return null
  const established = upper(raw.established)
  return {
    id: `studios-${raw.malId}`,
    type: 'studios',
    title: name,
    tag: upper(raw.role),
    meta: joinMeta([
      established && `EST. ${established}`,
      count(raw.works, 'TITLES'),
    ]),
    imageUrl: text(raw.imageUrl) || undefined,
    thumb: 'logo',
    href: `/search/anime/producer-${raw.malId}`,
  }
}

/**
 * Magazine row: top serialized manga and title count; links to a manga
 * search of its name.
 *
 * @returns `null` when the card has no name or MAL id
 */
export const toMagazineRow = (raw: Raw): QuickSearchRow | null => {
  const name = text(raw.name)
  if (!name || typeof raw.malId !== 'number') return null
  const topManga = isRaw(raw.topManga) ? text(raw.topManga.title) : ''
  return {
    id: `magazines-${raw.malId}`,
    type: 'magazines',
    title: name,
    subtitle: topManga || undefined,
    tag: 'MAGAZINE',
    meta: joinMeta([count(raw.works, 'MANGA')]),
    imageUrl: text(raw.imageUrl) || undefined,
    thumb: 'logo',
    href: buildFullSearchHref(name, 'manga'),
  }
}
