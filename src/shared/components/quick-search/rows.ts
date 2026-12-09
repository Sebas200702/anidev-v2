/**
 * Pure mapping from `GET /api/search` payloads to quick-search rows.
 *
 * @module shared/components/quick-search/rows
 * @remarks
 * Shared code cannot import a domain, so the card shapes are read through
 * small guards instead of the domain types. Malformed entries are skipped:
 * the modal must never break on one odd hit.
 */
import type { QuickSearchRow, QuickSearchType } from './types'

type Raw = Record<string, unknown>

const isRaw = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null

const text = (value: unknown): string =>
  typeof value === 'string' ? value : ''

const joinMeta = (parts: (string | number | undefined)[]) =>
  parts
    .filter((part) => part !== undefined && part !== '' && part !== 0)
    .join(' · ')

/** `/search?q=…&type=…` — the route redirects it to the composed URL. */
export const buildFullSearchHref = (
  q: string,
  type: QuickSearchType
): string => {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  params.set('type', type)
  return `/search?${params.toString()}`
}

/** Characters need 2+ characters (API rule); everything else 1. */
export const getMinQueryLength = (type: QuickSearchType): number =>
  type === 'characters' ? 2 : 1

const toRow = (type: QuickSearchType, raw: Raw): QuickSearchRow | null => {
  if (type === 'music') {
    const title = text(raw.title)
    if (!title || typeof raw.id !== 'number') return null
    const artists = Array.isArray(raw.artists)
      ? raw.artists.filter(isRaw).map((artist) => text(artist.name))
      : []
    return {
      id: `music-${raw.id}`,
      title,
      meta: joinMeta([text(raw.typeCode), artists.join(', ')]),
      href: buildFullSearchHref(title, type),
    }
  }

  const title = text(type === 'characters' ? raw.name : raw.title)
  if (!title || typeof raw.malId !== 'number') return null
  const image = text(type === 'characters' ? raw.imageUrl : raw.smallImageUrl)
  return {
    id: `${type}-${raw.malId}`,
    title,
    meta:
      type === 'characters'
        ? text(raw.nameKanji)
        : joinMeta([
            text(raw.type),
            typeof raw.year === 'number' ? raw.year : 0,
          ]),
    score: typeof raw.score === 'number' ? String(raw.score) : undefined,
    imageUrl: image || undefined,
    href:
      type === 'anime'
        ? `/anime/${raw.malId}`
        : buildFullSearchHref(title, type),
  }
}

/** Rows for one `GET /api/search` page of `type`. */
export const toQuickRows = (
  type: QuickSearchType,
  list: readonly unknown[]
): QuickSearchRow[] =>
  list
    .filter(isRaw)
    .map((raw) => toRow(type, raw))
    .filter((row): row is QuickSearchRow => row !== null)
