/**
 * Pure helpers of the home trending dossier.
 *
 * @module domains/search/components/home-dossier/helpers
 */
import type { TrendingEntry, TrendingKind } from '@search/mappers/home-trending'
import { buildSearchPath } from '@search/utils/search-url'
import type { TablerIcon } from '@tabler/icons-react'
import {
  DOSSIER_FALLBACK_ICON,
  DOSSIER_FIELD_ICONS,
  DOSSIER_TOP_SEARCH,
} from './constants'

/**
 * Search listing a catalog's top entries, for the "Top …" action.
 *
 * @example
 * ```typescript
 * getDossierTopHref('anime') // '/search/anime/sort-popularity'
 * ```
 */
export const getDossierTopHref = (kind: TrendingKind): string => {
  const { type, sort } = DOSSIER_TOP_SEARCH[kind]
  return buildSearchPath({
    type,
    sort,
    genre: [],
    status: [],
    format: [],
    page: 1,
  })
}

/** Glyph of a spec field or metric label; a hash when it has none. */
export const getDossierFieldIcon = (key: string): TablerIcon =>
  DOSSIER_FIELD_ICONS[key] ?? DOSSIER_FALLBACK_ICON

/** Value of a spec field of an entry, or `undefined` when absent. */
export const getDossierField = (
  entry: TrendingEntry,
  key: string
): string | undefined => entry.fields.find((field) => field.key === key)?.value

/**
 * Parts of the plate under the dossier: the title, then its season and studio,
 * or the first two facts of a catalog without them.
 */
export const getDossierPlate = (entry: TrendingEntry): string[] => {
  const named = ['Season', 'Studio']
    .map((key) => getDossierField(entry, key))
    .filter((value): value is string => Boolean(value))
  const facts = named.length
    ? named
    : entry.fields.slice(0, 2).map(({ value }) => String(value))
  return [entry.title, ...facts]
}
