/**
 * Fallback for a chapter the source lists but cannot serve pages for.
 *
 * @module domains/player/engines/manga/pageless-fallback
 */
import type { ChapterRef, MangaSource } from '@player/manga-sources'
import { resolveLanguageSwitch, type LanguageSwitch } from './language'

/**
 * The same chapter number in another language, with pages.
 *
 * @remarks
 * Tries the preferred language first, then every language the manga has, so a
 * fresh page load and in-app navigation settle on the same chapter. `null`
 * when no language has pages for it.
 */
export const findReadableElsewhere = async (
  source: MangaSource,
  ref: ChapterRef,
  preferred: string | undefined,
  signal?: AbortSignal
): Promise<LanguageSwitch | null> => {
  const languages = await source.listLanguages(ref.mangaId).catch(() => [])
  const candidates = [preferred, ...languages].filter(
    (code, at, all): code is string =>
      !!code && code !== ref.language && all.indexOf(code) === at
  )
  for (const language of candidates) {
    if (signal?.aborted) return null
    const found = await resolveLanguageSwitch(
      source,
      ref,
      language,
      signal
    ).catch(() => null)
    if (found) return found
  }
  return null
}
