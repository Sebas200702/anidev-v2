/**
 * Lookup of one home dossier panel, for the lazy panel partial.
 *
 * @module domains/search/services/home-trending/panel
 */
import type { TrendingEntry, TrendingKind } from '@search/mappers/home-trending'
import { HOME_TRENDING_KINDS } from './constants'
import { homeTrendingService } from './service'

/** Whether a route segment names a catalog of the dossier. */
export const isTrendingKind = (value: unknown): value is TrendingKind =>
  HOME_TRENDING_KINDS.includes(value as TrendingKind)

/**
 * The dossier entry of one catalog.
 *
 * @returns The entry, or `undefined` for an unknown catalog or a pick that
 * is currently unavailable.
 */
export const getDossierEntry = async (
  kind: string | undefined
): Promise<TrendingEntry | undefined> => {
  if (!isTrendingKind(kind)) return undefined
  const entries = await homeTrendingService.getDossier()
  return entries.find((entry) => entry.kind === kind)
}
