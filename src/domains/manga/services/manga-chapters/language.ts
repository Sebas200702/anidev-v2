/**
 * Language ordering and selection for the chapter picker.
 *
 * @module domains/manga/services/manga-chapters/language
 */
import type { MangaLanguageCount } from '@manga/repositories/manga-chapter'

/** Result of {@linkcode pickLanguage}. */
export interface LanguagePick {
  chosen: string
  /** The requested language that has no chapters (the fallback notice). */
  missing?: string
}

const byCountThenCode = (a: MangaLanguageCount, b: MangaLanguageCount) =>
  b.count - a.count || a.language.localeCompare(b.language)

/** Preferred language first (when present), the rest by chapter count. */
export const orderLanguages = (
  languages: readonly MangaLanguageCount[],
  preferred?: string
): MangaLanguageCount[] => {
  const sorted = [...languages].sort(byCountThenCode)
  const index = sorted.findIndex(({ language }) => language === preferred)
  if (index <= 0) return sorted
  return [
    sorted[index] as MangaLanguageCount,
    ...sorted.filter((_, i) => i !== index),
  ]
}

/**
 * Chooses the language to show: the requested one when it has chapters,
 * otherwise the one with most chapters (reporting what was missed).
 *
 * @returns `undefined` when no language has chapters
 */
export const pickLanguage = (
  languages: readonly MangaLanguageCount[],
  requested?: string
): LanguagePick | undefined => {
  if (languages.length === 0) return undefined
  if (requested && languages.some(({ language }) => language === requested)) {
    return { chosen: requested }
  }
  const best = orderLanguages(languages)[0] as MangaLanguageCount
  return requested
    ? { chosen: best.language, missing: requested }
    : { chosen: best.language }
}
