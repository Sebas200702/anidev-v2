/**
 * Opens a chapter in the reader's preferred language when it exists.
 *
 * @module domains/player/engines/manga/preferred-language
 */
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import type { MangaSource } from '@player/manga-sources'
import type { MangaItem } from '@player/types'
import { sameBaseLanguage } from '@player/utils/manga-language'
import { resolveLanguageSwitch } from './language'

/** The item to load and the preferred language it could not honour. */
export interface PreferredLanguageResult {
  item: MangaItem
  /** Preferred language the chapter does not have; `null` when none. */
  unavailable: string | null
}

/**
 * Swaps `item` for the same chapter number in `preferred`.
 *
 * @remarks
 * Only a chapter the player queued itself (`origin: 'auto'`, in-reader
 * navigation) follows the preference. A chapter the user opened by id (the
 * URL, the chapter list, "read") is honoured as is: swapping it showed other
 * scans than the id named and saved progress under another id.
 * Falls back to the item as is when there is no preference, it already
 * matches, or the chapter has no readable pages in that language. The
 * missing language is only reported when the item is in another base
 * language (`es-419` missing while reading `es` stays silent).
 */
export const applyPreferredLanguage = async (
  source: MangaSource,
  item: MangaItem,
  preferred: string | undefined,
  signal?: AbortSignal
): Promise<PreferredLanguageResult> => {
  const { mangaId, chapterId, language } = item.payload
  const numbered = parseChapterId(chapterId)?.kind === 'numbered'
  if (item.origin !== 'auto' && !numbered) return { item, unavailable: null }
  if (!preferred || preferred === language) return { item, unavailable: null }
  if (numbered) {
    // Reading `es` with `es-419` preferred: the server tries both anyway.
    if (sameBaseLanguage(preferred, language))
      return { item, unavailable: null }
    // No source yet: the server looks for this language first.
    return {
      item: { ...item, payload: { ...item.payload, language: preferred } },
      unavailable: null,
    }
  }
  const next = await resolveLanguageSwitch(
    source,
    { mangaId, chapterId, language },
    preferred,
    signal
  )
  if (!next) {
    // Reading `es` while `es-419` lacks the chapter is not worth a notice.
    const sameLanguage = sameBaseLanguage(preferred, language)
    return { item, unavailable: sameLanguage ? null : preferred }
  }
  return {
    item: {
      ...item,
      resourceId: `manga:${next.ref.chapterId}`,
      payload: {
        ...item.payload,
        chapterId: next.ref.chapterId,
        language: next.ref.language,
      },
    },
    unavailable: null,
  }
}
