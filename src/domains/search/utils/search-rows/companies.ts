/**
 * Row mappers for companies: anime studios/producers and manga magazines.
 *
 * @module domains/search/utils/search-rows/companies
 * @remarks
 * MAL reuses one numeric id for an anime company and a manga magazine, so
 * the API splits them into two catalogs; each row links to its own medium.
 */
import { buildNamedEntityHref } from '@utils/entity-route'
import { isRaw, joinMeta, positive, text, type Raw } from './guards'
import type { QuickSearchRow } from './types'

/** `role` of a company credited mostly as an animation studio. */
const STUDIO_ROLE = 'studio'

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
 * Studio row: role tag, founding year and title count. A company that
 * mostly works as a studio opens its studio page; any other role has no page
 * (it may hold no studio credit) and links to its anime.
 *
 * @returns `null` when the card has no name or MAL id
 */
export const toStudioRow = (raw: Raw): QuickSearchRow | null => {
  const name = text(raw.name)
  if (!name || typeof raw.malId !== 'number') return null
  // As stored (`Apr, 1957`): the comma and any hyphen belong to the date.
  const founded = text(raw.established)
  const established = founded === 'Unknown' ? '' : founded.toUpperCase()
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
    href:
      text(raw.role) === STUDIO_ROLE
        ? buildNamedEntityHref('studio', raw.malId, name)
        : `/search/anime/producer-${raw.malId}`,
  }
}

/**
 * Magazine row: top serialized manga and title count; opens the magazine page.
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
    href: buildNamedEntityHref('magazine', raw.malId, name),
  }
}
