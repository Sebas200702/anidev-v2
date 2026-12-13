/**
 * Manga source backed by the `/api/manga` endpoints.
 *
 * @module domains/player/manga-sources/api/service
 * @remarks
 * Silent by design: network errors, invalid payloads and empty chapters all
 * resolve to `[]`. While the server reports `pending` (it is still looking
 * for chapters, which it starts itself when a language has none) the list is
 * asked again with backoff until chapters arrive or the deadline passes. A
 * chapter whose pages come back empty is asked once more before giving up.
 */
import {
  mangaChaptersResponseSchema,
  mangaPagesResponseSchema,
} from '@manga/schemas/manga-chapters-schema'
import { pollChapters } from '@manga/utils/chapter-polling'
import type {
  ChapterRef,
  MangaChapterInfo,
  MangaPage,
  MangaSource,
} from '../types'
import { API_MANGA_SOURCE_ID, PAGES_RETRY_DELAY_MS } from './constants'

type ChaptersState = NonNullable<
  ReturnType<typeof mangaChaptersResponseSchema.parse>['data']
>

/** Injectable collaborators, replaced in tests. */
export interface ApiMangaSourceOptions {
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  /** How long a pending chapter list is awaited. */
  pollDeadlineMs?: number
  pagesRetryDelayMs?: number
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/** Reads chapters and pages from the manga API of this app. */
export class ApiMangaSource implements MangaSource {
  readonly id = API_MANGA_SOURCE_ID
  private readonly request: typeof fetch
  private readonly sleep: (ms: number) => Promise<void>

  constructor(private readonly options: ApiMangaSourceOptions = {}) {
    this.request = options.fetch ?? ((...args) => fetch(...args))
    this.sleep = options.sleep ?? defaultSleep
  }

  async listLanguages(mangaId: string): Promise<string[]> {
    const state = await this.fetchChapters(`/api/manga/${mangaId}/chapters`)
    return state?.languages.map((entry) => entry.language) ?? []
  }

  async listChapters(
    mangaId: string,
    language: string
  ): Promise<MangaChapterInfo[]> {
    const query = `?lang=${encodeURIComponent(language)}`
    const state = await this.fetchChapters(
      `/api/manga/${mangaId}/chapters${query}`,
      language
    )
    // The server falls back to another language when this one is not stored
    // yet; those chapters must never pass as the asked language.
    return (state?.chapters ?? [])
      .filter((chapter) => chapter.language === language)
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
    const pages = await this.fetchPages(ref)
    if (pages.length > 0) return pages
    await this.sleep(this.options.pagesRetryDelayMs ?? PAGES_RETRY_DELAY_MS)
    return this.fetchPages(ref)
  }

  private async fetchPages(ref: ChapterRef): Promise<MangaPage[]> {
    const json = await this.getJson(
      `/api/manga/${ref.mangaId}/chapters/${ref.chapterId}/pages`
    )
    const parsed = mangaPagesResponseSchema.safeParse(json)
    if (!parsed.success || !parsed.data.data) return []
    return [...parsed.data.data.pages].sort((a, b) => a.index - b.index)
  }

  private async fetchChapters(
    url: string,
    language?: string
  ): Promise<ChaptersState | null> {
    const { state } = await pollChapters<ChaptersState>({
      language,
      sleep: this.sleep,
      now: this.options.now,
      deadlineMs: this.options.pollDeadlineMs,
      fetchState: async () => {
        const parsed = mangaChaptersResponseSchema.safeParse(
          await this.getJson(url)
        )
        return parsed.success ? (parsed.data.data ?? null) : null
      },
    })
    return state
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
