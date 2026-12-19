/**
 * Manga source over in-memory chapters, for tests and the showcase.
 *
 * @module domains/player/manga-sources/fixture/service
 */
import type {
  ChapterRef,
  MangaChapterInfo,
  MangaPage,
  MangaSource,
} from '@player/manga-sources/types'
import {
  FIXTURE_CHAPTER_COUNT,
  FIXTURE_MANGA_SOURCE_ID,
  FIXTURE_PAGE_COUNT,
  FIXTURE_PAGE_SIZE,
  FIXTURE_WIDE_PAGE_SIZE,
} from './constants'

/** Languages offered by the default library. */
const DEFAULT_LANGUAGES = ['en', 'es'] as const

/**
 * Builds `count` placeholder pages; page 3 is a wide spread so double-page
 * detection has something to find.
 */
export const buildFixturePages = (
  chapterId: string,
  count: number = FIXTURE_PAGE_COUNT
): MangaPage[] =>
  Array.from({ length: count }, (_, index) => ({
    index,
    url: `/fixtures/manga/${chapterId}/${index + 1}.webp`,
    ...(index === 3 ? FIXTURE_WIDE_PAGE_SIZE : FIXTURE_PAGE_SIZE),
  }))

/** Default library: the same chapter numbers in every language. */
export const buildFixtureChapters = (): MangaChapterInfo[] =>
  DEFAULT_LANGUAGES.flatMap((language) =>
    Array.from({ length: FIXTURE_CHAPTER_COUNT }, (_, i) => ({
      chapterId: `${language}-${i + 1}`,
      number: i + 1,
      language,
      title: null,
      pageCount: FIXTURE_PAGE_COUNT,
    }))
  )

/** Serves a fixed set of chapters; unknown chapters have no pages. */
export class FixtureMangaSource implements MangaSource {
  readonly id = FIXTURE_MANGA_SOURCE_ID

  constructor(
    private readonly chapters: MangaChapterInfo[] = buildFixtureChapters(),
    private readonly pages: Record<string, MangaPage[]> = {}
  ) {}

  async listLanguages(): Promise<string[]> {
    return [...new Set(this.chapters.map((chapter) => chapter.language))]
  }

  async listChapters(
    _mangaId: string,
    language: string
  ): Promise<MangaChapterInfo[]> {
    return this.chapters
      .filter((chapter) => chapter.language === language)
      .toSorted((a, b) => a.number - b.number)
  }

  async getPages(ref: ChapterRef): Promise<MangaPage[]> {
    const known = this.chapters.some((c) => c.chapterId === ref.chapterId)
    if (!known) return []
    return this.pages[ref.chapterId] ?? buildFixturePages(ref.chapterId)
  }
}
