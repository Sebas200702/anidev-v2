/**
 * Runtime validator for `/api/manga/:malId/chapters/:chapterId/pages` payloads.
 *
 * @module domains/player/manga-sources/api/page-validators
 */
import { isFiniteNumber, isRecord, isStringArray } from './guards'

/** Pages payload returned by `GET /api/manga/:malId/chapters/:chapterId/pages`. */
export interface MangaPagesState {
  chapter?: { id: number; number: number; language: string }
  provider: string | null
  providers?: string[]
  format?: 'images' | 'text'
  pages: Array<{ index: number; url: string }>
  text?: string[]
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

export const isMangaPagesState = (value: unknown): value is MangaPagesState => {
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
