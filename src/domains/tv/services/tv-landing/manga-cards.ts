/**
 * Cards of the TV manga landing.
 *
 * @module domains/tv/services/tv-landing/manga-cards
 */
import type { MangaAdaptationPair, TodayChapter } from '@manga/types'
import type { TvCardData } from '@tv/utils/card-data'
import { tvAnimeHref, tvMangaHref } from '@tv/utils/tv-href'

/** A work of the landing: its cover and one line. */
export const poster = (
  {
    malId,
    title,
    imageUrl,
  }: { malId: number; title: string; imageUrl: string },
  meta: string
): TvCardData => ({
  href: tvMangaHref(malId),
  title,
  imageUrl,
  meta,
  shape: 'poster',
})

/** The newest day with chapters that is not in the future. */
export const latestDay = (
  chapters: readonly TodayChapter[],
  today: string
): TodayChapter[] => {
  const day = chapters
    .map(({ date }) => date)
    .toSorted((a, b) => a.localeCompare(b))
    .findLast((date) => date <= today)
  return chapters.filter(({ date }) => date === day)
}

/** Each manga beside the anime made from it. */
export const mapPairs = (pairs: readonly MangaAdaptationPair[]): TvCardData[] =>
  pairs.flatMap((pair) => [
    poster(
      {
        malId: pair.mangaId,
        title: pair.mangaTitle,
        imageUrl: pair.mangaImageUrl,
      },
      'Manga'
    ),
    {
      href: tvAnimeHref(pair.animeId),
      title: pair.animeTitle,
      imageUrl: pair.animeImageUrl,
      meta: 'Anime',
      shape: 'poster',
    },
  ])
