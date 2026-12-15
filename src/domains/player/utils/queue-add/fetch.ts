/**
 * Episode and chapter lists the add-to-queue picker offers.
 *
 * @module domains/player/utils/queue-add/fetch
 * @remarks
 * Read from the public episodes and chapters APIs when the picker opens.
 * Never throws: a failed first request is `undefined`, which the picker
 * shows as an error.
 */
import { QUEUE_ADD_LIMIT } from './constants'
import type { PickerChapter, PickerEpisode } from './types'

type Fetcher = (url: string) => Promise<Pick<Response, 'ok' | 'json'>>

const defaultFetcher: Fetcher = (url) => fetch(url)

/** Episodes the API allows per request (its maximum). */
const EPISODE_PAGE_SIZE = 100

const readJson = async <T>(
  fetcher: Fetcher,
  url: string
): Promise<T | undefined> => {
  try {
    const response = await fetcher(url)
    return response.ok ? ((await response.json()) as T) : undefined
  } catch {
    return undefined
  }
}

interface EpisodesPage {
  data?: { number?: unknown; title?: unknown; imageUrl?: unknown }[]
  meta?: { total?: number; hasNext?: boolean }
}

const toEpisode = (
  row: NonNullable<EpisodesPage['data']>[number]
): PickerEpisode | undefined => {
  if (!Number.isInteger(row.number)) return undefined
  return {
    number: row.number as number,
    ...(typeof row.title === 'string' && row.title ? { title: row.title } : {}),
    ...(typeof row.imageUrl === 'string' && row.imageUrl
      ? { imageUrl: row.imageUrl }
      : {}),
  }
}

/**
 * Reads the episodes of `malId` in order, page by page, keeping at most
 * {@link QUEUE_ADD_LIMIT}.
 *
 * @returns The episodes and the anime's episode count, or `undefined` when
 * the first page failed
 */
export const fetchAnimeEpisodes = async (
  malId: number,
  fetcher: Fetcher = defaultFetcher
): Promise<{ episodes: PickerEpisode[]; total: number } | undefined> => {
  const episodes: PickerEpisode[] = []
  let total = 0
  let page = 1
  while (episodes.length < QUEUE_ADD_LIMIT) {
    const body = await readJson<EpisodesPage>(
      fetcher,
      `/api/anime/${malId}/episodes?page=${page}&limit=${EPISODE_PAGE_SIZE}`
    )
    if (!body) {
      if (page === 1) return undefined
      break
    }
    total = body.meta?.total ?? total
    for (const row of body.data ?? []) {
      const episode = toEpisode(row)
      if (episode) episodes.push(episode)
    }
    if (!body.meta?.hasNext) break
    page += 1
  }
  return { episodes: episodes.slice(0, QUEUE_ADD_LIMIT), total }
}

interface ChaptersBody {
  data?: {
    chapters?: {
      id: number
      number: number
      language: string
      title: string | null
    }[]
  }
}

/** Reads the chapters of `malId` in `language`, oldest first. */
export const fetchMangaChapters = async (
  malId: number,
  language?: string,
  fetcher: Fetcher = defaultFetcher
): Promise<PickerChapter[] | undefined> => {
  const query = language ? `?lang=${encodeURIComponent(language)}` : ''
  const body = await readJson<ChaptersBody>(
    fetcher,
    `/api/manga/${malId}/chapters${query}`
  )
  const chapters = body?.data?.chapters
  if (!chapters) return undefined
  return [...chapters]
    .sort((a, b) => a.number - b.number)
    .map((chapter) => ({
      id: String(chapter.id),
      number: chapter.number,
      language: chapter.language,
      ...(chapter.title ? { title: chapter.title } : {}),
    }))
}
