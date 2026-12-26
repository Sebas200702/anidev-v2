/**
 * The still of an episode, from the public episode list.
 *
 * @module domains/search/components/continue-shelf/episode-still
 */
import type { EpisodeRelease } from '@anime/utils/episode-release'
import type { ContinueFetch } from './account'

/** Episodes per page asked of the public episode list. */
const EPISODE_PAGE_SIZE = 100

export interface EpisodeStill {
  id: number
  title: string
  imageUrl: string | null
  /** `null` = no restriction. */
  release?: EpisodeRelease | null
}

const stills = new Map<string, Promise<EpisodeStill | null>>()

/**
 * The episode's own id, title and still from the public episode list (the
 * data the watch page's queue draws its thumbnails from): one request per
 * anime and page load, however many cards ask.
 */
export const fetchEpisodeStill = (
  fetchImpl: ContinueFetch,
  malId: number,
  number: number
): Promise<EpisodeStill | null> => {
  const page = Math.ceil(number / EPISODE_PAGE_SIZE)
  const url = `/api/anime/${malId}/episodes?page=${page}&limit=${EPISODE_PAGE_SIZE}`
  const cached = stills.get(`${url}#${number}`)
  if (cached) return cached
  const request = (async (): Promise<EpisodeStill | null> => {
    try {
      const response = await fetchImpl(url)
      if (!response.ok) return null
      const { data } = (await response.json()) as { data?: unknown }
      const list = Array.isArray(data) ? data : []
      const found = list.find(
        (episode) => (episode as { number?: unknown })?.number === number
      ) as
        | {
            id?: unknown
            title?: unknown
            imageUrl?: unknown
            release?: EpisodeRelease | null
          }
        | undefined
      if (typeof found?.id !== 'number') return null
      return {
        id: found.id,
        title: typeof found.title === 'string' ? found.title : '',
        imageUrl: typeof found.imageUrl === 'string' ? found.imageUrl : null,
        release: found.release ?? null,
      }
    } catch {
      return null
    }
  })()
  stills.set(`${url}#${number}`, request)
  return request
}

/** Forgets the episode lookups (tests). */
export const resetEpisodeStills = (): void => stills.clear()
