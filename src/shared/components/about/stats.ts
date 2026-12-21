/**
 * Hero stats of the About page.
 *
 * @module shared/components/about/stats
 */
import type { AboutCounts, AboutStat } from './types'

const format = new Intl.NumberFormat('en-US')

/**
 * Builds the hero stats from the catalog sizes.
 *
 * @remarks
 * A catalog whose count is `0` is dropped (an empty database must not
 * advertise "0+ anime"). Counts are rounded down upstream, hence the `+`.
 *
 * @example
 * buildAboutStats({ anime: 29400, manga: 0, music: 18000, character: 87000 })
 * // [{ value: '29,400+', label: 'Anime', href: '/search/anime' }, …]
 */
export const buildAboutStats = (counts: AboutCounts): AboutStat[] =>
  (
    [
      ['anime', 'Anime', '/search/anime'],
      ['manga', 'Manga', '/search/manga'],
      ['music', 'Songs', '/search/music'],
      ['character', 'Characters', '/search/characters'],
    ] as const
  ).flatMap(([key, label, href]) =>
    counts[key] > 0
      ? [{ value: `${format.format(counts[key])}+`, label, href }]
      : []
  )
