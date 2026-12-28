/**
 * `<head>` copy of the catalog landings.
 *
 * @module domains/seo/utils/landing-metadata/util
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

export const LANDING_PATHS = [
  '/anime',
  '/manga',
  '/music',
  '/calendar',
] as const

export type LandingPath = (typeof LANDING_PATHS)[number]

const COPY: Record<LandingPath, { title: string; description: string }> = {
  '/anime': {
    title: 'Anime: airing today, this season and top rated - AniDev',
    description:
      'Anime on air today in Japan time, the titles of the season, the best rated of all time and the catalog by genre, format, studio and decade.',
  },
  '/manga': {
    title: 'Manga: read online, top rated and magazines - AniDev',
    description:
      'Manga, manhwa and manhua you can read, finished series, the best rated, manga behind popular anime and the catalog by reader and magazine.',
  },
  '/music': {
    title: 'Anime music: openings and endings - AniDev',
    description:
      'Listen to anime openings and endings: the most popular themes, this season, artists, themes by anime and by year.',
  },
  '/calendar': {
    title: 'Anime and manga release calendar - AniDev',
    description:
      'When the next anime episodes and manga chapters come out, day by day in your time zone, and every premiere of each season.',
  },
}

/**
 * @param path - Landing path
 * @param baseUrl - Public origin of the site
 * @param locale - Language of the copy; English without one
 * @returns Title, description and canonical URL
 */
export const getLandingMetadata = (
  path: LandingPath,
  baseUrl: string,
  locale?: Locale
) => {
  const t = translator(locale)
  return {
    title: t(COPY[path].title),
    description: t(COPY[path].description),
    url: new URL(path, baseUrl).href,
  }
}
