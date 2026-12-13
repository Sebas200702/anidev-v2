/**
 * Resolves the readable pages of one chapter, silently.
 *
 * @module domains/manga/services/manga-pages/service
 * @remarks
 * Walks the chapter's providers in preference order (recently failing ones
 * last, never dropped) and takes the first that answers with pages. A failure
 * is recorded and absorbed; if every provider fails the result is an empty
 * page list, never an error, so the reader degrades without any error UI.
 * Provider URLs are never returned: each page becomes a signed same-origin
 * proxy URL.
 */
import {
  getFailedMangaProviders,
  recordMangaSourceFailure,
} from '../../cache/manga-source-health'
import { mangaChapterRepository } from '../../repositories/manga-chapter'
import { mangaProviderClient } from '../manga-provider-client'
import { mangaResolveService } from '../manga-resolve'
import {
  MANGA_IMAGE_PROXY_PATH,
  mintMangaImageToken,
} from '../manga-image-token'
import type { MangaPagesState } from './types'

const EMPTY: MangaPagesState = {
  chapter: undefined,
  provider: null,
  pages: [],
}

export const mangaPagesService = {
  /**
   * @param mangaId - MyAnimeList id the chapter must belong to
   * @param chapterId - `manga_chapter.id`
   * @throws {InfraError} On database failure
   */
  async getPages(mangaId: number, chapterId: number): Promise<MangaPagesState> {
    const found = await mangaChapterRepository.getChapterSources(
      mangaId,
      chapterId
    )
    if (!found) return EMPTY

    const failed = await getFailedMangaProviders(
      chapterId,
      found.sources.map((source) => source.provider)
    )
    const ordered = [...found.sources].sort(
      (a, b) =>
        Number(failed.has(a.provider)) - Number(failed.has(b.provider)) ||
        a.priority - b.priority
    )
    const chapter = {
      id: found.id,
      number: Number(found.number),
      language: found.language,
    }

    for (const source of ordered) {
      const result = await mangaProviderClient.requestPages({
        provider: source.provider,
        ref: source.ref,
        language: found.language,
      })
      if (result.status !== 'ok') {
        void recordMangaSourceFailure(chapterId, source.provider)
        continue
      }
      return {
        chapter,
        provider: source.provider,
        pages: result.pages.map((url, index) => ({
          index,
          url: `${MANGA_IMAGE_PROXY_PATH}${mintMangaImageToken({
            url,
            headers: result.headers,
          })}`,
        })),
      }
    }
    // Every stored ref failed: they may be stale, so re-resolve the language
    // in the background (cooldown-gated) for the reader's next attempt.
    void mangaResolveService.refreshLanguage(mangaId, found.language)
    return { chapter, provider: null, pages: [] }
  },
}
