/**
 * Constants of the home category shelves.
 *
 * @module shared/utils/home-shelf/constants
 */
import type { HomeShelfKind, HomeShelfTheme } from './types'

/**
 * Genres a shelf may draw: broad, well-stocked catalog genres shared by
 * anime and manga (MAL names).
 */
export const HOME_SHELF_GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Mystery',
  'Drama',
  'Fantasy',
  'Romance',
  'Sci-Fi',
  'Sports',
  'Slice of Life',
  'Supernatural',
  'Suspense',
] as const

/** Catalog of each home shelf, top to bottom before the shuffle. */
export const HOME_SHELF_LAYOUT = ['anime', 'manga', 'anime', 'music'] as const

/** Theme types a music shelf may draw. */
export const HOME_SHELF_FORMATS = ['OP', 'ED'] as const

/** Eras a shelf may add on top of its genre or format (inclusive years). */
export const HOME_SHELF_ERAS: readonly HomeShelfTheme[] = [
  { yearFrom: 2000, yearTo: 2012 },
  { yearFrom: 2013, yearTo: 2019 },
  { yearFrom: 2020 },
]

/** Probability a shelf narrows its theme to an era. */
export const HOME_SHELF_ERA_CHANCE = 0.5

/** Items fetched per theme (the popularity-ordered pool sampled from). */
export const HOME_SHELF_POOL_SIZE = 24

/** Cards shown per shelf. */
export const HOME_SHELF_TAKE = 12

/** Fewest items a theme needs before the era, then the genre, is dropped. */
export const HOME_SHELF_MIN_ITEMS = 8

/** Japanese name per genre or theme type, drawn behind the heading. */
export const HOME_SHELF_KANJI: Readonly<Record<string, string>> = {
  Action: 'アクション',
  Adventure: '冒険',
  Comedy: 'コメディ',
  Mystery: 'ミステリー',
  Drama: 'ドラマ',
  Fantasy: 'ファンタジー',
  Romance: '恋愛',
  'Sci-Fi': 'ＳＦ',
  Sports: 'スポーツ',
  'Slice of Life': '日常',
  Supernatural: '超常',
  Suspense: 'サスペンス',
  OP: 'オープニング',
  ED: 'エンディング',
}

/** Kanji of a shelf without genre or format ("popular"). */
export const HOME_SHELF_FALLBACK_KANJI = '人気'

/** Catalog noun per shelf kind, used in the heading. */
export const HOME_SHELF_NOUN: Readonly<Record<HomeShelfKind, string>> = {
  anime: 'anime',
  manga: 'manga',
  music: 'anime themes',
}

/** Heading noun of a music shelf per theme type. */
export const HOME_SHELF_FORMAT_NOUN: Readonly<Record<'OP' | 'ED', string>> = {
  OP: 'anime openings',
  ED: 'anime endings',
}
