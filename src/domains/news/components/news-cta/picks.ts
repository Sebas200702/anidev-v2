/**
 * One thing to watch, one to read and one to play, from what just came out.
 *
 * @module domains/news/components/news-cta/picks
 */
import { translator } from '@shared/i18n/translate'
import { getMusicRoute } from '@player/utils/music-item'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'
import type { NewsPicks, NewsPickSources } from './types'

/** The latest one out by `today`, the best scored of that day. */
const latest = <T extends { date: string; score: number | null }>(
  items: readonly T[],
  today: string
): T | undefined =>
  items
    .filter(({ date }) => date <= today)
    .sort(
      (a, b) => b.date.localeCompare(a.date) || (b.score ?? 0) - (a.score ?? 0)
    )[0]

/** @returns Only the picks that have data */
export const buildNewsPicks = ({
  today,
  episodes,
  chapters,
  songs,
  locale,
}: NewsPickSources): NewsPicks => {
  const t = translator(locale)
  const picks: NewsPicks = {}
  const episode = latest(episodes, today)
  if (episode) {
    const number = episode.episode
      ? ` · ${t('Episode {number}', { number: episode.episode })}`
      : ''
    picks.watch = {
      line: `${episode.title}${number}`,
      href: buildCatalogHref('anime', episode.malId, episode.title),
      imageUrl: episode.artUrl,
    }
  }
  const chapter = latest(chapters, today)
  if (chapter) {
    picks.read = {
      line: `${chapter.title} · ${t('new chapter')}`,
      spine: chapter.title,
      href: buildCatalogHref('manga', chapter.malId, chapter.title),
      imageUrl: chapter.posterUrl,
    }
  }
  const song = songs.find((item) => item.isPlayable && item.audioUrl)
  if (song) {
    const artist = song.artists.map(({ name }) => name).join(', ')
    const theme = song.anime
      ? t('{title} opening', { title: song.anime.title })
      : song.title
    picks.play = {
      line: [artist, theme].filter(Boolean).join(' · '),
      href: getMusicRoute(song.id, song.title),
      imageUrl: song.coverUrl,
      audioUrl: song.audioUrl,
      title: song.title,
      artist,
    }
  }
  return picks
}
