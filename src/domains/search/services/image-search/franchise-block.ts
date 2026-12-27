/**
 * Franchise-first answer (S25): the starting point, the image's entry and the
 * watch order of the franchise an answer belongs to.
 *
 * @module domains/search/services/image-search/franchise-block
 * @remarks
 * Reuses the S19/S23 franchise walk and the catalog hydration. Never throws:
 * a failed lookup simply yields no block, so the answer stays as it was.
 */

import type { AnimeDB } from '@anime/types'
import type { ImageSearchFranchise } from '@search/schemas/image-search-franchise-schema'
import type { AnimeSearchCard } from '@search/types'
import { logger } from '@utils/logger-util'
import { chronological, startingPoint } from './franchise-order'

/** Most entries a watch order lists. */
export const WATCH_ORDER_MAX = 30

/** Types a watch order lists; Specials, Music, CM, PV and the like are left out. */
const WATCH_TYPES = new Set(['tv', 'movie', 'ova', 'ona'])

/** Fewer entries than this after the type filter: list them all. */
const WATCH_MIN_ENTRIES = 2

const isWatchType = (type: string | null | undefined): boolean =>
  WATCH_TYPES.has(type?.trim().toLowerCase() ?? '')

/** Catalog lookups of the franchise block (injectable). */
export type FranchiseProviders = {
  franchiseComponents: (ids: number[]) => Promise<number[][]>
  findAnimeByMalIds: (ids: number[]) => Promise<AnimeDB[]>
  hydrate: (rows: AnimeDB[]) => Promise<AnimeSearchCard[]>
}

/** What the answer says about the image's entry. */
export type FranchiseRequest = {
  /** Anime ids of the answer; the first one picks the franchise. */
  seeds: number[]
  /** Franchise name; defaults to the starting point's title. */
  name?: string
  /** Entry the image most likely comes from. */
  probableId?: number | null
  /** The answer is exact: only a sequel gets a block. */
  exact?: boolean
  /** Only a model supports the answer: its entry is a guess. */
  modelOnly?: boolean
}

/**
 * Builds the block, or `null` when the answer is not part of a multi-entry
 * franchise, is already its starting point (exact answers) or a lookup fails.
 */
export async function buildFranchise(
  req: FranchiseRequest,
  providers: FranchiseProviders
): Promise<ImageSearchFranchise | null> {
  const seed = req.seeds[0]
  if (seed === undefined) return null
  try {
    const components = await providers.franchiseComponents(req.seeds)
    const ids = components.find((c) => c.includes(seed))
    if (!ids || ids.length < 2) return null
    const ordered = chronological(await providers.findAnimeByMalIds(ids))
    const primary = startingPoint(ordered)
    if (!primary || ordered.length < 2) return null
    if (req.exact && primary.malId === seed) return null
    const [card] = await providers.hydrate([primary])
    if (!card) return null
    const probable = req.probableId ?? null
    const typed = ordered.filter((r) => isWatchType(r.type))
    const listed = typed.length >= WATCH_MIN_ENTRIES ? typed : ordered
    const keep = listed.filter(
      (r, i) => i < WATCH_ORDER_MAX || r.malId === probable
    )
    if (probable !== null && !keep.some((r) => r.malId === probable)) {
      const own = ordered.find((r) => r.malId === probable)
      if (own) keep.push(own)
      keep.sort((a, b) => ordered.indexOf(a) - ordered.indexOf(b))
    }
    return {
      name: req.name ?? card.title,
      primary: card,
      imageEntry:
        probable === null
          ? null
          : {
              malId: probable,
              confident: req.exact === true && !req.modelOnly,
            },
      watchOrder: keep.map((r) => ({
        malId: r.malId,
        title: r.title ?? '',
        type: r.type ?? null,
        year: r.year ?? null,
        season: r.season ?? null,
        episodes: r.episodes ?? null,
        probable: r.malId === probable,
      })),
    }
  } catch (err) {
    logger.warn({ err }, 'Franchise block failed; answering without it')
    return null
  }
}
