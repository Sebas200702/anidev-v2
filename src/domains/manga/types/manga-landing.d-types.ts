/**
 * Payloads of the manga landing page (`/manga`).
 *
 * @module domains/manga/types/manga-landing
 */

/** A work with chapters the site can open. */
export interface ReadableManga {
  malId: number
  title: string
  chapters: number
  /** Language codes, the most complete first. */
  languages: string[]
  imageUrl: string
}

/** A spine of the closing shelf. */
export interface ShelfManga {
  malId: number
  title: string
  /** `manga_chapter.id` of the first chapter. */
  chapterId: number
  chapterNumber: number
  imageUrl: string
}

/** A work of a ranked list. */
export interface RankedManga {
  malId: number
  title: string
  type: string
  status: string
  year: number | null
  chapters: number | null
  volumes: number | null
  score: number | null
  imageUrl: string
}

/** A reader group or format: how many works and some of their covers. */
export interface MangaGroup {
  name: string
  count: number
  coverUrls: string[]
}

/** A manga and the anime adapted from it. */
export interface MangaAdaptationPair {
  mangaId: number
  mangaTitle: string
  animeId: number
  animeTitle: string
  mangaImageUrl: string
  animeImageUrl: string
}

export interface LandingMagazine {
  malId: number
  name: string
  count: number
}

/** A work with a chapter published around today. */
export interface TodayChapter {
  malId: number
  title: string
  /** Publication date, `YYYY-MM-DD`; chapters have no hour. */
  date: string
  /** Works published that date, more than the cards when it is capped. */
  dayTotal: number
  /** Highest chapter number of that date, `null` when unknown. */
  chapter: number | null
  magazine: string | null
  imageUrl: string
}

/** Everything `/manga` shows that is not a plain list of cards. */
export interface MangaLanding {
  readable: ReadableManga[]
  shelf: ShelfManga[]
  demographics: MangaGroup[]
  types: MangaGroup[]
  finished: RankedManga[]
  top: RankedManga[]
  pairs: MangaAdaptationPair[]
  magazines: LandingMagazine[]
  /** First credited author of the best-rated work. */
  author: string | null
}
