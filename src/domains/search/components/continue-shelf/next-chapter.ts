/**
 * The chapter after a finished one, from the public chapter route.
 *
 * @module domains/search/components/continue-shelf/next-chapter
 */
import type { ContinueFetch } from './account'

export interface NextChapter {
  /** Stored id, or a number (`n12`) when the language has no source. */
  id: number | string
  number: number
  volume?: number | null
}

const lookups = new Map<string, Promise<NextChapter | null>>()

/**
 * Next readable chapter in the language of `chapterId`: one request per
 * chapter and page load. `null` after the last chapter or when it cannot be
 * read (the title then leaves the shelf).
 */
export const fetchNextChapter = (
  fetchImpl: ContinueFetch,
  mangaId: number,
  chapterId: string
): Promise<NextChapter | null> => {
  const url = `/api/manga/${mangaId}/chapters/${encodeURIComponent(chapterId)}/next`
  const cached = lookups.get(url)
  if (cached) return cached
  const request = (async (): Promise<NextChapter | null> => {
    try {
      const response = await fetchImpl(url)
      if (!response.ok) return null
      const { data } = (await response.json()) as { data?: unknown }
      const { id, number, volume } = (data ?? {}) as Record<string, unknown>
      return (typeof id === 'number' || typeof id === 'string') &&
        typeof number === 'number'
        ? {
            id,
            number,
            volume: typeof volume === 'number' ? volume : null,
          }
        : null
    } catch {
      return null
    }
  })()
  lookups.set(url, request)
  return request
}

/** Forgets the chapter lookups (tests). */
export const resetNextChapters = (): void => lookups.clear()
