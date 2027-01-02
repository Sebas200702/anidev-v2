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
} from '@manga/cache/manga-source-health'
import { mangaChapterRepository } from '@manga/repositories/manga-chapter'
import { mangaProviderClient } from '@manga/services/manga-provider-client'
import {
  MANGA_IMAGE_PROXY_PATH,
  mintMangaImageToken,
} from '@manga/services/manga-image-token'
import type { MangaPagesState } from './types'

const EMPTY: MangaPagesState = {
  chapter: undefined,
  provider: null,
  pages: [],
}

/** Upstream pages of one chapter, before any URL is signed. */
export interface ResolvedMangaPages {
  chapter: NonNullable<MangaPagesState['chapter']>
  provider: string | null
  providers?: string[]
  format?: 'images' | 'text'
  urls: string[]
  text?: string[]
  headers: Record<string, string>
}

/**
 * Finds the first provider that answers with pages (or only `preferredProvider`
 * when explicitly requested by the reader).
 *
 * @returns `undefined` when the chapter does not exist for that manga
 * @throws {InfraError} On database failure
 */
const resolveUpstream = async (
  mangaId: number,
  chapterId: number,
  preferredProvider?: string
): Promise<ResolvedMangaPages | undefined> => {
  const found = await mangaChapterRepository.getChapterSources(
    mangaId,
    chapterId
  )
  if (!found) return undefined

  const failed = await getFailedMangaProviders(
    chapterId,
    found.sources.map((source) => source.provider)
  )
  const ordered = [...found.sources].sort(
    (a, b) =>
      Number(failed.has(a.provider)) - Number(failed.has(b.provider)) ||
      a.priority - b.priority
  )
  const providers = ordered.map((source) => source.provider)
  const candidates = preferredProvider
    ? ordered.filter((source) => source.provider === preferredProvider)
    : ordered
  const chapter = {
    id: found.id,
    number: Number(found.number),
    language: found.language,
  }

  for (const source of candidates) {
    const result = await mangaProviderClient.requestPages({
      provider: source.provider,
      ref: source.ref,
      language: found.language,
    })
    if (result.status !== 'ok') {
      void recordMangaSourceFailure(chapterId, source.provider)
      continue
    }
    if (result.format === 'text' && result.text && result.text.length > 0) {
      return {
        chapter,
        provider: source.provider,
        providers,
        format: 'text',
        urls: [],
        text: result.text,
        headers: {},
      }
    }
    return {
      chapter,
      provider: source.provider,
      providers,
      urls: result.pages,
      headers: result.headers,
    }
  }
  return { chapter, provider: null, providers, urls: [], headers: {} }
}

export const mangaPagesService = {
  /**
   * Upstream page URLs of a chapter, unsigned. Server-side use only.
   *
   * @throws {InfraError} On database failure
   */
  resolveUpstream,

  /**
   * @param mangaId - MyAnimeList id the chapter must belong to
   * @param chapterId - `manga_chapter.id`
   * @throws {InfraError} On database failure
   */
  async getPages(
    mangaId: number,
    chapterId: number,
    preferredProvider?: string
  ): Promise<MangaPagesState> {
    const resolved = await resolveUpstream(
      mangaId,
      chapterId,
      preferredProvider
    )
    if (!resolved) return EMPTY
    const { chapter, provider, providers, format, urls, text, headers } =
      resolved
    const withProviders = providers && providers.length > 0 ? { providers } : {}
    if (format === 'text' && text && text.length > 0) {
      return {
        chapter,
        provider,
        ...withProviders,
        format: 'text',
        pages: [],
        text,
      }
    }
    return {
      chapter,
      provider,
      ...withProviders,
      pages: urls.map((url, index) => ({
        index,
        url: `${MANGA_IMAGE_PROXY_PATH}${mintMangaImageToken({ url, headers })}`,
      })),
    }
  },
}
