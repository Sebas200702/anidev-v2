/**
 * Writes a TV view into the receiver markup.
 *
 * @module domains/player/components/cast-tv/render
 */
import type { TvUi } from '@player/cast/protocol'
import type { TvModel, TvView } from '@player/cast/tv-screen'
import { NEXT_WINDOW } from '@player/cast/tv-screen/constants'
import type { StoryboardCue } from '@player/engines/episode/previews/types'
import type { LyricLine } from '@player/utils/lyric-timing'
import { clock, each, show, source, text, width } from './dom'
import { renderEpisode } from './episode'
import { renderReader } from './render-reader'
import { renderSong } from './render-song'
import { renderTimeline } from './timeline'

function renderCards(model: TvModel, { skip, upNext }: TvView) {
  if (skip) {
    text('skip-label', skip.label)
    text('skip-left', `${clock(skip.end - model.position)} left`)
    width(
      'skip-progress',
      (model.position - skip.start) / (skip.end - skip.start)
    )
  }
  if (!upNext) return
  const kicker =
    upNext.number === undefined ? 'Up next' : `Next · Ep. ${upNext.number}`
  text('next-kicker', upNext.isOrder ? 'Your queue is done' : kicker)
  text('next-title', upNext.title)
  const count = `Play now · ${upNext.seconds} s`
  text('next-count', upNext.isOrder ? 'OK · Continue' : count)
  source('next-art', upNext.artworkUrl)
  width('next-progress', 1 - upNext.seconds / NEXT_WINDOW)
}

export function renderTv(
  model: TvModel,
  view: TvView,
  cues: readonly StoryboardCue[] = [],
  lines: readonly LyricLine[] = []
) {
  const { screen, skip, upNext } = view
  show('idle', screen === 'idle')
  show('loading', screen === 'loading')
  show('error', screen === 'error')
  show('paused', view.showDetails)
  show('subtitles', !view.showDetails)
  show('buffering', screen === 'buffering')
  show('info', view.showInfo)
  show('corner', view.showClock)
  show('skip', Boolean(skip) && !upNext)
  show('next', Boolean(upNext))
  show('toast', Boolean(view.toast))
  text('toast-title', view.toast ?? '')
  for (const name of ['skip', 'next'])
    each(name, (node) => {
      node.style.bottom = `${view.cardBottom}%`
    })
  if (model.episode) renderEpisode(model.episode)
  renderTimeline(model, view, cues)
  // Set once per draw: emptying and refilling a picture makes it blink.
  const cover = model.track?.isVideo ? model.track.coverUrl : undefined
  const thumb = model.track ? cover : model.episode?.thumbnailUrl
  source('episode-thumb', thumb)
  show('episode-box', view.showThumbnail && Boolean(thumb))
  each('line', (node) => {
    // The seek preview takes the room of the title.
    node.hidden =
      !model.ui.episodeTitle || view.showDetails || view.screen === 'seeking'
  })
  renderCards(model, view)
  renderSong(model, lines)
  renderReader(model, Date.now())
  renderMediaChrome(model, view)
  document.documentElement.style.setProperty('--tv-accent', model.ui.accent)
  const sender = model.ui.sender === 'computer' ? 'computer' : 'phone'
  text('origin', `Changed from your ${sender}`)
  text('advice', `Pick another video server on your ${sender}.`)
}

/** A song or a chapter hides the screens made for an episode. */
function renderMediaChrome({ track, chapter, ui }: TvModel, view: TvView) {
  if (!track && !chapter) return
  for (const name of ['idle', 'loading', 'paused', 'skip']) show(name, false)
  show('subtitles', false)
  if (chapter) {
    for (const name of ['buffering', 'error', 'info', 'next']) show(name, false)
    return
  }
  // The bar of a song stays; a music video hides it like an episode.
  const isBar = !track!.isVideo || view.showInfo
  show('info', isBar && view.screen !== 'idle')
  text('line', [track!.title, track!.artist].filter(Boolean).join(' · '))
  each('line', (node) => {
    node.hidden =
      !track!.isVideo || !ui.episodeTitle || view.screen === 'seeking'
  })
}

export function renderClock(now: Date, { device, clock: hasClock }: TvUi) {
  const time = now.toLocaleTimeString('en', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  text('clock', time)
  text('device', [device, hasClock && time].filter(Boolean).join(' · '))
}
