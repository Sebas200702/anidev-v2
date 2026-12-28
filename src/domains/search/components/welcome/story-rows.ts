/**
 * The three lines of a work in the opening.
 *
 * @module domains/search/components/welcome/story-rows
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { WelcomeWork } from '@search/types'

const join = (...parts: (string | number | null | false)[]) =>
  parts.filter(Boolean).join(' · ')

export const toStoryRows = (
  { anime, manga, songs }: WelcomeWork,
  locale?: Locale
) => {
  const t = translator(locale)
  const episodes =
    anime.episodes === 1
      ? t('1 episode')
      : anime.episodes && t('{count} episodes', { count: anime.episodes })
  const volumes =
    manga.volumes === 1
      ? t('1 volume')
      : manga.volumes && t('{count} volumes', { count: manga.volumes })
  return [
    {
      verb: 'Watch' as const,
      href: anime.href,
      text: join('Anime', anime.year, episodes),
    },
    {
      verb: 'Read' as const,
      href: manga.href,
      text: join(
        'Manga',
        volumes || (manga.year && t('since {year}', { year: manga.year }))
      ),
    },
    ...songs.slice(0, 1).map((song) => ({
      verb: 'Listen' as const,
      href: song.href,
      text: join(song.title, song.artist),
    })),
  ]
}
