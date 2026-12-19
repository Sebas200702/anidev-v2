/**
 * Gives device-only entries a title and art, and applies the parental floor.
 * A finished episode resolves to the next one, from its start.
 *
 * @module domains/search/components/continue-shelf/resolve
 * @remarks
 * Local stores keep ids, not titles: only entries the account does not cover
 * are asked for; a title that cannot be resolved is left out.
 */
import type { ContinueFetch } from './account'
import { fetchEpisodeStill } from './episode-still'
import { isFinishedPosition } from './finished'
import { hasAdultGenre } from './parental'
import { getMangaCoverUrl } from './view-model'
import type { ContinueItem, LocalAnimeEntry, LocalMangaEntry } from './types'

interface Basics {
  title: string
  titleEnglish: string | null
  titleJapanese: string | null
  imageUrl: string | null
  genres: string[]
}

/** Options of {@link resolveLocalItems}. */
export interface ResolveOptions {
  /** Leave out adult titles (they stay in storage). */
  hideAdult: boolean
}

const fetchBasics = async (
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

const iso = (time: number): string => new Date(time).toISOString()

const resolveAnime = async (
  entry: LocalAnimeEntry,
  fetchImpl: ContinueFetch,
  { hideAdult }: ResolveOptions
): Promise<ContinueItem | null> => {
  const finished = isFinishedPosition(entry.seconds, entry.duration)
  const [basics, still, next] = await Promise.all([
    fetchBasics(fetchImpl, `/api/anime/${entry.malId}`),
    fetchEpisodeStill(fetchImpl, entry.malId, entry.number),
    finished
      ? fetchEpisodeStill(fetchImpl, entry.malId, entry.number + 1)
      : Promise.resolve(null),
  ])
  if (!basics || (hideAdult && hasAdultGenre('anime', basics.genres))) {
    return null
  }
  // A finished episode hands the title over to the next one, from its start.
  const number = next ? entry.number + 1 : entry.number
  const shown = next ?? still
  return {
    kind: 'anime',
    animeId: entry.malId,
    title: basics.title,
    titleEnglish: basics.titleEnglish,
    titleJapanese: basics.titleJapanese,
    posterUrl: basics.imageUrl,
    episodeId: shown?.id ?? 0,
    episodeNumber: number,
    episodeTitle: shown?.title || null,
    thumbnailUrl: shown?.imageUrl ?? basics.imageUrl,
    progressSeconds: next ? 0 : entry.seconds,
    durationSeconds: next || entry.duration <= 0 ? null : entry.duration,
    href: `/anime/${entry.malId}/episode/${number}`,
    updatedAt: iso(entry.updatedAt),
  }
}

const resolveManga = async (
  entry: LocalMangaEntry,
  fetchImpl: ContinueFetch,
  { hideAdult }: ResolveOptions
): Promise<ContinueItem | null> => {
  const basics = await fetchBasics(fetchImpl, `/api/manga/${entry.mangaId}`)
  if (!basics || (hideAdult && hasAdultGenre('manga', basics.genres))) {
    return null
  }
  const hasPage = Boolean(entry.source && entry.chapterId) && entry.page >= 0
  const query = new URLSearchParams({
    source: entry.source,
    chapter: entry.chapterId,
    page: String(entry.page),
  })
  return {
    kind: 'manga',
    mangaId: entry.mangaId,
    title: basics.title,
    titleEnglish: basics.titleEnglish,
    titleJapanese: basics.titleJapanese,
    coverUrl: getMangaCoverUrl(entry.mangaId),
    source: entry.source,
    chapterId: entry.chapterId,
    chapterNumber: entry.chapterNumber,
    page: entry.page,
    pageCount: entry.pageCount,
    pageImageUrl: hasPage
      ? `/api/manga/${entry.mangaId}/page-thumb?${query}`
      : null,
    href: `/manga/${entry.mangaId}/chapter/${entry.chapterId}`,
    updatedAt: iso(entry.updatedAt),
  }
}

/** Items of the entries that could be resolved. */
export const resolveLocalItems = async (
  entries: { anime: LocalAnimeEntry[]; manga: LocalMangaEntry[] },
  fetchImpl: ContinueFetch,
  options: ResolveOptions = { hideAdult: false }
): Promise<ContinueItem[]> => {
  const resolved = await Promise.all([
    ...entries.anime.map((entry) => resolveAnime(entry, fetchImpl, options)),
    ...entries.manga.map((entry) => resolveManga(entry, fetchImpl, options)),
  ])
  return resolved.filter((item): item is ContinueItem => item !== null)
}
