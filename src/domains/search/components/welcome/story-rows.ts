/**
 * The three lines of a work in the opening.
 *
 * @module domains/search/components/welcome/story-rows
 */
import type { WelcomeWork } from '@search/types'

const join = (...parts: (string | number | null | false)[]) =>
  parts.filter(Boolean).join(' · ')

const count = (total: number | null, noun: string) => {
  if (!total) return null
  const plural = total === 1 ? '' : 's'
  return `${total} ${noun}${plural}`
}

export const toStoryRows = ({ anime, manga, songs }: WelcomeWork) => [
  {
    verb: 'Watch' as const,
    href: anime.href,
    text: join('Anime', anime.year, count(anime.episodes, 'episode')),
  },
  {
    verb: 'Read' as const,
    href: manga.href,
    text: join(
      'Manga',
      count(manga.volumes, 'volume') ?? (manga.year && `since ${manga.year}`)
    ),
  },
  ...songs.slice(0, 1).map((song) => ({
    verb: 'Listen' as const,
    href: song.href,
    text: join(song.title, song.artist),
  })),
]
