/**
 * Writes the facts of the episode, which change with the episode only.
 *
 * @module domains/player/components/cast-tv/episode
 */
import type { TvEpisode } from '@player/cast/protocol'
import { show, source, text } from './dom'

export function renderEpisode(episode: TvEpisode) {
  const number = episode.episodeNumber
  const code =
    number === undefined ? undefined : `E${String(number).padStart(2, '0')}`
  const title = episode.episodeTitle ?? episode.seriesTitle
  const facts = [
    episode.year,
    episode.durationMinutes && `${episode.durationMinutes} min`,
    episode.genres.slice(0, 2).join(', '),
  ].filter(Boolean)
  text('title', title)
  text('numbered', [code, title].filter(Boolean).join(' — '))
  text('line', [episode.seriesTitle, code, title].filter(Boolean).join(' · '))
  text('up', number === undefined ? 'Up now' : `Up now · Episode ${number}`)
  text('score', episode.score?.toFixed(2) ?? '')
  show('score-box', episode.score !== undefined)
  text('facts', facts.map((fact) => `· ${fact}`).join(' '))
  text('synopsis', episode.synopsis ?? '')
  text('chips', episode.chips.join(' · '))
  source('art', episode.artworkUrl)
  source('poster', episode.posterUrl)
  source('logo', episode.logoUrl)
}
