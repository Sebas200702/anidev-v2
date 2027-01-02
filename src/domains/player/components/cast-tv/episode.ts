/**
 * Writes the facts of the episode, which change with the episode only.
 *
 * @module domains/player/components/cast-tv/episode
 */
import type { TvEpisode } from '@player/cast/protocol'
import { show, source, text } from './dom'

/** The score, drawn apart, is the first fact when there is one. */
const joinFacts = (facts: unknown[], isScored: boolean) =>
  `${isScored && facts.length > 0 ? '· ' : ''}${facts.join(' · ')}`

export function renderEpisode(episode: TvEpisode) {
  const number = episode.episodeNumber
  const code =
    number === undefined ? undefined : `E${String(number).padStart(2, '0')}`
  const title = episode.episodeTitle ?? episode.seriesTitle
  const facts = [
    episode.year,
    episode.durationMinutes && `${episode.durationMinutes} min`,
  ].filter(Boolean)
  const genres = episode.genres.slice(0, 2).join(', ')
  const numbered = [code, title].filter(Boolean)
  text('title', title)
  text('numbered', numbered.join(' · '))
  text('line', `${episode.seriesTitle} · ${numbered.join(' — ')}`)
  text('up', number === undefined ? 'Up now' : `Up now · Episode ${number}`)
  text('score', episode.score?.toFixed(2) ?? '')
  show('score-box', episode.score !== undefined)
  const isScored = episode.score !== undefined
  text('facts', joinFacts(facts, isScored))
  text('all-facts', joinFacts([...facts, genres].filter(Boolean), isScored))
  text('synopsis', episode.synopsis ?? '')
  text('chips', episode.chips.join(' · '))
  source('art', episode.artworkUrl)
  source('poster', episode.posterUrl)
  source('logo', episode.logoUrl)
}
