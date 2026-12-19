/**
 * The title data a card needs, from the public detail routes.
 *
 * @module domains/search/components/continue-shelf/basics
 */
import type { ContinueFetch } from './account'

export interface Basics {
  title: string
  titleEnglish: string | null
  titleJapanese: string | null
  imageUrl: string | null
  genres: string[]
}

export const fetchBasics = async (
  fetchImpl: ContinueFetch,
  url: string
): Promise<Basics | null> => {
  try {
    const response = await fetchImpl(url)
    if (!response.ok) return null
    const { data } = (await response.json()) as {
      data?: {
        title?: unknown
        titleEnglish?: unknown
        titleJapanese?: unknown
        imageUrl?: unknown
        genres?: unknown
      }
    }
    if (typeof data?.title !== 'string') return null
    return {
      title: data.title,
      titleEnglish:
        typeof data.titleEnglish === 'string' ? data.titleEnglish : null,
      titleJapanese:
        typeof data.titleJapanese === 'string' ? data.titleJapanese : null,
      imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : null,
      genres: Array.isArray(data.genres)
        ? data.genres.filter((genre) => typeof genre === 'string')
        : [],
    }
  } catch {
    return null
  }
}
