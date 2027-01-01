/**
 * Row shapes the continue list reads from the account.
 *
 * @module domains/user/repositories/continue/types
 */

/** Latest episode of one anime: unfinished, or finished with a next one. */
export interface ContinueAnimeRow {
  animeId: number
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  episodeId: number
  episodeNumber: number
  episodeTitle: string | null
  progressSeconds: number
  durationSeconds: number | null
  /** The episode is done; the next one is offered in its place. */
  finished: boolean
  nextEpisodeId: number | null
  nextEpisodeNumber: number | null
  nextEpisodeTitle: string | null
  /** Air date stored on the next episode, if any. */
  nextEpisodeAired?: string | null
  updatedAt: Date
}

/** Reading position of one manga: unfinished, or finished with a next chapter. */
export interface ContinueMangaRow {
  mangaId: number
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  source: string
  chapterId: string
  chapterNumber: number | null
  page: number
  pageCount: number
  /** The chapter is done; the next one is offered in its place. */
  finished: boolean
  nextChapterId: number | null
  nextChapterNumber: number | null
  /** Next chapter with no source in the language; it is never skipped. */
  nextMissingNumber: number | null
  updatedAt: Date
}
