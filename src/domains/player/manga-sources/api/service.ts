/**
 * Manga source backed by the `/api/manga` endpoints.
 *
 * @module domains/player/manga-sources/api/service
 * @remarks
 * Silent by design: network errors, invalid payloads and empty chapters all
 * resolve to `[]`. While the server reports `pending` (it is still fetching
 * chapters), the list is asked again quietly a few times.
 */
import {
  mangaChaptersResponseSchema,
  mangaPagesResponseSchema,
} from '@manga/schemas/manga-chapters-schema'
import { readPrefs } from '@player/services/persistence'
import { isOnMobileData } from '@player/utils/connection'
import { sizePageUrl } from '@player/utils/manga-page-size'
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import type {
  ChapterRef,
  MangaChapterInfo,
  MangaPage,
  MangaSource,
} from '../types'
import {
  API_MANGA_SOURCE_ID,
  PENDING_MAX_RETRIES,
  PENDING_RETRY_DELAY_MS,
} from './constants'

/** Injectable collaborators, replaced in tests. */
export interface ApiMangaSourceOptions {
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  pendingMaxRetries?: number
  pendingRetryDelayMs?: number
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/** Without a language the server picks the best one. */
const toLanguageQuery = (language: string): string =>
  language ? `?lang=${encodeURIComponent(language)}` : ''

/** Reads chapters and pages from the manga API of this app. */
export class ApiMangaSource implements MangaSource {
  readonly id = API_MANGA_SOURCE_ID
  private readonly request: typeof fetch
  private readonly sleep: (ms: number) => Promise<void>
  private readonly maxRetries: number
  private readonly retryDelayMs: number
  private readonly storedRefs = new Map<string, ChapterRef>()

  constructor(options: ApiMangaSourceOptions = {}) {
    this.request = options.fetch ?? ((...args) => fetch(...args))
    this.sleep = options.sleep ?? defaultSleep
    this.maxRetries = options.pendingMaxRetries ?? PENDING_MAX_RETRIES
    this.retryDelayMs = options.pendingRetryDelayMs ?? PENDING_RETRY_DELAY_MS
  }

  async listLanguages(mangaId: string): Promise<string[]> {
    const state = await this.fetchChapters(`/api/manga/${mangaId}/chapters`)
    return state?.languages.map((entry) => entry.language) ?? []
  }

  async listChapters(
    mangaId: string,
    language: string
  ): Promise<MangaChapterInfo[]> {
    const query = toLanguageQuery(language)
    const state = await this.fetchChapters(
      `/api/manga/${mangaId}/chapters${query}`
    )
    return (state?.chapters ?? [])
      .map((chapter) => ({
        chapterId: String(chapter.id),
        number: chapter.number,
        language: chapter.language,
        title: chapter.title,
        pageCount: chapter.pageCount,
      }))
      .sort((a, b) => a.number - b.number)
  }

  async getPages(ref: ChapterRef): Promise<MangaPage[]> {
    const isNumbered = parseChapterId(ref.chapterId)?.kind === 'numbered'
    const query = isNumbered ? toLanguageQuery(ref.language) : ''
    const json = await this.getJson(
      `/api/manga/${ref.mangaId}/chapters/${ref.chapterId}/pages${query}`
    )
    const parsed = mangaPagesResponseSchema.safeParse(json)
    if (!parsed.success || !parsed.data.data) return []
    const { chapter } = parsed.data.data
    if (isNumbered && chapter) {
      this.storedRefs.set(`${ref.mangaId}:${ref.chapterId}`, {
        mangaId: ref.mangaId,
        chapterId: String(chapter.id),
        language: chapter.language,
      })
    }
    const { manga: size } = readPrefs().saving
    const isMobile = isOnMobileData()
    return [...parsed.data.data.pages]
      .sort((a, b) => a.index - b.index)
      .map((page) => ({ ...page, url: sizePageUrl(page.url, size, isMobile) }))
  }

  getStoredRef(ref: ChapterRef): ChapterRef | undefined {
    return this.storedRefs.get(`${ref.mangaId}:${ref.chapterId}`)
  }

  private async fetchChapters(url: string) {
    for (let attempt = 0; ; attempt += 1) {
      const parsed = mangaChaptersResponseSchema.safeParse(
        await this.getJson(url)
      )
      if (!parsed.success || !parsed.data.data) return null
      const state = parsed.data.data
      if (!state.pending || attempt >= this.maxRetries) return state
      await this.sleep(this.retryDelayMs)
    }
  }

  private async getJson(url: string): Promise<unknown> {
    try {
      const response = await this.request(url)
      return response.ok ? await response.json() : null
    } catch {
      return null
    }
  }
}
