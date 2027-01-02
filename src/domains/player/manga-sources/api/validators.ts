/**
 * Lightweight runtime validators for `/api/manga` client payloads.
 *
 * @module domains/player/manga-sources/api/validators
 * @remarks
 * Mirrors `mangaChaptersResponseSchema` and `mangaPagesResponseSchema` without
 * importing Zod into the client bundle.
 */

/** One chapter entry returned by `GET /api/manga/:malId/chapters`. */
export interface MangaChapterItem {
  id: number
  number: number
  language: string
  title: string | null
  pageCount: number | null
  providers: string[]
  volume?: number | null
  publishedAt?: string | null
  thumbnailUrl?: string
}

/** Chapter list payload returned by `GET /api/manga/:malId/chapters`. */
export interface MangaChaptersState {
  chapters: MangaChapterItem[]
  languages: Array<{ language: string; count: number }>
  pending: boolean
}

/** Pages payload returned by `GET /api/manga/:malId/chapters/:chapterId/pages`. */
export interface MangaPagesState {
  chapter?: { id: number; number: number; language: string }
  provider: string | null
  providers?: string[]
  format?: 'images' | 'text'
  pages: Array<{ index: number; url: string }>
  text?: string[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string')

const isOptionalNullableNumber = (
  value: unknown
): value is number | null | undefined =>
  value === undefined || value === null || isFiniteNumber(value)

const isOptionalNullableString = (
  value: unknown
): value is string | null | undefined =>
  value === undefined || value === null || typeof value === 'string'

const isEnvelopeValid = (value: unknown): value is Record<string, unknown> => {
  if (!isRecord(value)) return false
  if (typeof value.status !== 'number' || !Number.isInteger(value.status)) {
    return false
  }
  if (value.error !== undefined && typeof value.error !== 'string') return false
  if (value.code !== undefined && typeof value.code !== 'string') return false
  if (value.meta !== undefined && !isRecord(value.meta)) return false
  return true
}

const isMangaChapterItem = (value: unknown): value is MangaChapterItem => {
  if (!isRecord(value)) return false
  if (!isFiniteNumber(value.id)) return false
  if (!isFiniteNumber(value.number)) return false
  if (typeof value.language !== 'string') return false
  if (value.title !== null && typeof value.title !== 'string') return false
  if (value.pageCount !== null && !isFiniteNumber(value.pageCount)) return false
  if (!isStringArray(value.providers)) return false
  if (!isOptionalNullableNumber(value.volume)) return false
  if (!isOptionalNullableString(value.publishedAt)) return false
  if (
    value.thumbnailUrl !== undefined &&
    typeof value.thumbnailUrl !== 'string'
  ) {
    return false
  }
  return true
}

const isLanguageCount = (
  value: unknown
): value is { language: string; count: number } =>
  isRecord(value) &&
  typeof value.language === 'string' &&
  isFiniteNumber(value.count)

const isMangaChaptersState = (value: unknown): value is MangaChaptersState => {
  if (!isRecord(value)) return false
  if (typeof value.pending !== 'boolean') return false
  if (
    !Array.isArray(value.chapters) ||
    !value.chapters.every(isMangaChapterItem)
  ) {
    return false
  }
  if (
    !Array.isArray(value.languages) ||
    !value.languages.every(isLanguageCount)
  ) {
    return false
  }
  return true
}

const isChapterSummary = (
  value: unknown
): value is { id: number; number: number; language: string } =>
  isRecord(value) &&
  isFiniteNumber(value.id) &&
  isFiniteNumber(value.number) &&
  typeof value.language === 'string'

const isPageEntry = (value: unknown): value is { index: number; url: string } =>
  isRecord(value) &&
  isFiniteNumber(value.index) &&
  typeof value.url === 'string'

const isMangaPagesState = (value: unknown): value is MangaPagesState => {
  if (!isRecord(value)) return false
  if (value.chapter !== undefined && !isChapterSummary(value.chapter)) {
    return false
  }
  if (value.provider !== null && typeof value.provider !== 'string') {
    return false
  }
  if (value.providers !== undefined && !isStringArray(value.providers)) {
    return false
  }
  if (
    value.format !== undefined &&
    value.format !== 'images' &&
    value.format !== 'text'
  ) {
    return false
  }
  if (value.text !== undefined && !isStringArray(value.text)) {
    return false
  }
  if (!Array.isArray(value.pages) || !value.pages.every(isPageEntry)) {
    return false
  }
  return true
}

/** Validates an API envelope and returns its `MangaChaptersState` data, or `null`. */
export const parseMangaChaptersData = (
  value: unknown
): MangaChaptersState | null => {
  if (!isEnvelopeValid(value)) return null
  return isMangaChaptersState(value.data) ? value.data : null
}

/** Validates an API envelope and returns its `MangaPagesState` data, or `null`. */
export const parseMangaPagesData = (value: unknown): MangaPagesState | null => {
  if (!isEnvelopeValid(value)) return null
  return isMangaPagesState(value.data) ? value.data : null
}
