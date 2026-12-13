/**
 * Resolves everything the manga detail page needs, silently.
 *
 * @module domains/manga/utils/resolve-manga-page/util
 * @remarks
 * Loads the full DTO (slug redirect, 404, 503 handled as a typed result so
 * the page stays a thin container) and the stored chapters. A refresh is
 * always requested in the background (cooldown-gated); only when NOTHING is
 * stored does the page wait, bounded by {@link MANGA_REFRESH_WAIT_MS}, so the
 * first visit can already show chapters. The client then keeps hydrating.
 */
import { InfraError } from '@shared/errors/app-error'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mangaChaptersService } from '../../services/manga-chapters'
import type { MangaChaptersState } from '../../services/manga-chapters'
import { mangaFullService } from '../../services/manga-full'
import {
  MANGA_REFRESH_WAIT_MS,
  mangaRefresher,
} from '../../services/manga-refresh'
import type { MangaFullDetails } from '../../types'
import { buildMangaHref } from '../manga-chapter-href'

export type MangaPageResolution =
  | { kind: 'not-found' }
  | { kind: 'degraded' }
  | { kind: 'redirect'; location: string }
  | { kind: 'ok'; manga: MangaFullDetails; state: MangaChaptersState }

const parseMalId = (raw: string | undefined): number | undefined => {
  if (!raw || !/^\d+$/.test(raw)) return undefined
  const malId = Number(raw)
  return Number.isSafeInteger(malId) && malId > 0 ? malId : undefined
}

const delay = (ms: number): Promise<void> =>
  new Promise((done) => setTimeout(done, ms))

/**
 * Stored chapters of a manga, requesting the silent background refresh.
 *
 * @param manga - Manga whose chapters to load
 * @param language - Optional language filter
 * @returns The chapter state; waits (bounded) only when nothing is stored
 */
export const loadMangaChapters = async (
  manga: Pick<MangaFullDetails, 'malId' | 'title' | 'titles'>,
  language?: string
): Promise<MangaChaptersState> => {
  const { malId } = manga
  const refreshing = mangaRefresher.refreshInBackground({
    malId,
    title: manga.title,
    synonyms: manga.titles
      .filter((entry) => entry.type === 'synonym')
      .map((entry) => entry.title),
  })
  let state = await mangaChaptersService.list(malId, language)
  if (state.chapters.length === 0) {
    await Promise.race([refreshing, delay(MANGA_REFRESH_WAIT_MS)])
    state = await mangaChaptersService.list(malId, language)
  }
  return state
}

/**
 * @param params - Raw route params plus the optional `lang` query value
 * @returns A typed resolution the page maps to a response
 */
export const resolveMangaPage = async ({
  malId: rawMalId,
  slug,
  language,
}: {
  malId: string | undefined
  slug?: string
  language?: string
}): Promise<MangaPageResolution> => {
  const malId = parseMalId(rawMalId)
  if (malId === undefined) return { kind: 'not-found' }

  let manga: MangaFullDetails
  try {
    const result: StaleResult<MangaFullDetails> =
      await mangaFullService.getMangaFullByMalId(malId)
    manga = result.value
  } catch (error) {
    return error instanceof InfraError
      ? { kind: 'degraded' }
      : { kind: 'not-found' }
  }
  if (slug !== manga.slug) {
    return { kind: 'redirect', location: buildMangaHref(malId, manga.slug) }
  }

  return { kind: 'ok', manga, state: await loadMangaChapters(manga, language) }
}
