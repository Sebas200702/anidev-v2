/**
 * Gives device-only entries a title and art, and applies the parental floor.
 * A finished episode or chapter resolves to the next
 * one, from its start.
 *
 * @module domains/search/components/continue-shelf/resolve
 * @remarks
 * Local stores keep ids, not titles: only entries the account does not cover
 * are asked for; a title that cannot be resolved is left out.
 */
import { isReleased } from '@anime/utils/episode-release'
import type { ContinueFetch } from './account'
import { fetchEpisodeStill } from './episode-still'
import { isFinishedPage, isFinishedPosition } from './finished'
import { chapterCoverUrl } from '@manga/utils/manga-chapter-cover'
import { withMediaRevision } from '@utils/media-revision'
import { fetchNextChapter, type NextChapter } from './next-chapter'
import { fetchBasics } from './basics'
import { hasAdultGenre } from './parental'
import type { ContinueItem, LocalAnimeEntry, LocalMangaEntry } from './types'

/** Options of {@link resolveLocalItems}. */
export interface ResolveOptions {
  /** Leave out adult titles (they stay in storage). */
  hideAdult: boolean
}

const iso = (time: number): string => new Date(time).toISOString()

const resolveAnime = async (
  entry: LocalAnimeEntry,
  fetchImpl: ContinueFetch,
  { hideAdult }: ResolveOptions
): Promise<ContinueItem | null> => {
  const finished = isFinishedPosition(entry.seconds, entry.duration)
  const [basics, still, following] = await Promise.all([
    fetchBasics(fetchImpl, `/api/anime/${entry.malId}`),
    fetchEpisodeStill(fetchImpl, entry.malId, entry.number),
    finished
      ? fetchEpisodeStill(fetchImpl, entry.malId, entry.number + 1)
      : Promise.resolve(null),
  ])
  if (!basics || (hideAdult && hasAdultGenre('anime', basics.genres))) {
    return null
  }
  const next =
    following && isReleased(following.release ?? null, Date.now())
      ? following
      : null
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

/** Cover of the volume of the chapter shown, the manga cover when unknown. */
const coverOf = (entry: LocalMangaEntry, next: NextChapter | null): string => {
  if (next) return chapterCoverUrl(entry.mangaId, next.volume)
  return entry.coverUrl
    ? withMediaRevision(entry.coverUrl)
    : chapterCoverUrl(entry.mangaId, null)
}

const resolveManga = async (
  entry: LocalMangaEntry,
  fetchImpl: ContinueFetch,
  { hideAdult }: ResolveOptions
): Promise<ContinueItem | null> => {
  const [basics, next] = await Promise.all([
    fetchBasics(fetchImpl, `/api/manga/${entry.mangaId}`),
    isFinishedPage(entry.page, entry.pageCount)
      ? fetchNextChapter(fetchImpl, entry.mangaId, entry.chapterId)
      : Promise.resolve(null),
  ])
  if (!basics || (hideAdult && hasAdultGenre('manga', basics.genres))) {
    return null
  }
  const chapterId = next ? String(next.id) : entry.chapterId
  const page = next ? 0 : entry.page
  const query = new URLSearchParams({
    source: entry.source,
    chapter: chapterId,
    page: String(page),
  })
  return {
    kind: 'manga',
    mangaId: entry.mangaId,
    title: basics.title,
    titleEnglish: basics.titleEnglish,
    titleJapanese: basics.titleJapanese,
    coverUrl: coverOf(entry, next),
    source: entry.source,
    chapterId,
    chapterNumber: next ? next.number : entry.chapterNumber,
    page,
    pageCount: next ? 0 : entry.pageCount,
    pageImageUrl:
      entry.source && chapterId
        ? `/api/manga/${entry.mangaId}/page-thumb?${query}`
        : null,
    href: `/manga/${entry.mangaId}/chapter/${chapterId}`,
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
