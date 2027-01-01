/**
 * Episode and chapter lists the add-to-queue picker offers.
 *
 * @module domains/player/utils/queue-add/fetch
 * @remarks
 * Read from the public episodes and chapters APIs when the picker opens.
 * Never throws: a failed first request is `undefined`, which the picker
 * shows as an error.
 */
import { type EpisodeRelease, isReleased } from '@anime/utils/episode-release'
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
  data?: {
    number?: unknown
    title?: unknown
    imageUrl?: unknown
    release?: EpisodeRelease | null
  }[]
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

const hasAired = ({ release }: NonNullable<EpisodesPage['data']>[number]) =>
  isReleased(release ?? null, Date.now())

/** The aired episodes of one page, in order. */
const toEpisodes = (body: EpisodesPage | undefined): PickerEpisode[] =>
  (body?.data ?? []).filter(hasAired).flatMap((row) => {
    const episode = toEpisode(row)
    return episode ? [episode] : []
  })

/**
 * Reads the episodes of `malId` in order, keeping at most
 * {@link QUEUE_ADD_LIMIT}.
 *
 * @remarks Page 1 gives the total; the remaining pages (up to the limit) are
 * then asked for together. A later page that fails is left out. Without a
 * total the pages are read one by one while `hasNext` holds. Unreleased
 * episodes are neither listed nor counted.
 * @returns The episodes and the anime's episode count, or `undefined` when
 * the first page failed
 */
export const fetchAnimeEpisodes = async (
  malId: number,
  fetcher: Fetcher = defaultFetcher
): Promise<{ episodes: PickerEpisode[]; total: number } | undefined> => {
  const readPage = (page: number) =>
    readJson<EpisodesPage>(
      fetcher,
      `/api/anime/${malId}/episodes?page=${page}&limit=${EPISODE_PAGE_SIZE}`
    )
  const first = await readPage(1)
  if (!first) return undefined
  const total = first.meta?.total
  const maxPages = Math.ceil(QUEUE_ADD_LIMIT / EPISODE_PAGE_SIZE)
  const bodies: (EpisodesPage | undefined)[] = [first]
  if (typeof total === 'number') {
    const pages = Math.min(Math.ceil(total / EPISODE_PAGE_SIZE), maxPages)
    const rest = await Promise.all(
      Array.from({ length: Math.max(pages - 1, 0) }, (_, i) => readPage(i + 2))
    )
    bodies.push(...rest)
  } else {
    let body: EpisodesPage | undefined = first
    for (let page = 2; body?.meta?.hasNext && page <= maxPages; page++) {
      body = await readPage(page)
      bodies.push(body)
    }
  }
  const unaired = bodies
    .flatMap((body) => body?.data ?? [])
    .filter((row) => !hasAired(row)).length
  return {
    episodes: bodies.flatMap(toEpisodes).slice(0, QUEUE_ADD_LIMIT),
    total: total === undefined ? 0 : total - unaired,
  }
}

interface ChaptersBody {
  data?: {
    chapters?: {
      id: number
      number: number
      language: string
      title: string | null
      volume?: number | null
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
    .toSorted((a, b) => a.number - b.number)
    .map((chapter) => ({
      id: String(chapter.id),
      number: chapter.number,
      language: chapter.language,
      volume: chapter.volume,
      ...(chapter.title ? { title: chapter.title } : {}),
    }))
}
