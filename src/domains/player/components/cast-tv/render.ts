/**
 * Writes a TV view into the receiver markup.
 *
 * @module domains/player/components/cast-tv/render
 */
import type { TvModel, TvView } from '@player/cast/tv-screen'
import { NEXT_COUNTDOWN_MS } from '@player/cast/tv-screen/constants'
import type { StoryboardCue } from '@player/engines/episode/previews/types'
import { clock, each, show, source, text, width } from './dom'
import { renderEpisode } from './episode'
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
  text('next-kicker', `Next · Ep. ${upNext.number}`)
  text('next-title', upNext.title)
  text('next-count', `Play now · ${upNext.seconds} s`)
  source('next-art', upNext.artworkUrl)
  width('next-progress', 1 - (upNext.seconds * 1000) / NEXT_COUNTDOWN_MS)
}

export function renderTv(
  model: TvModel,
  view: TvView,
  cues: readonly StoryboardCue[] = []
) {
  const { screen, skip, upNext } = view
  show('idle', screen === 'idle')
  show('loading', screen === 'loading')
  show('error', screen === 'error')
  show('paused', screen === 'paused')
  show('buffering', screen === 'buffering')
  show('info', view.showInfo)
  show('corner', view.showClock)
  show('skip', Boolean(skip) && !upNext)
  show('next', Boolean(upNext))
  show('toast', Boolean(view.toast))
  text('toast-title', view.toast ?? '')
  for (const name of ['skip', 'next'])
    each(name, (node) => {
      node.dataset.raised = String(view.showInfo)
    })
  if (model.episode) renderEpisode(model.episode)
  renderTimeline(model, view, cues)
  each('line', (node) => {
    node.hidden = !model.ui.episodeTitle || screen === 'paused'
  })
  renderCards(model, view)
  document.documentElement.style.setProperty(
    '--color-brand-300',
    model.ui.accent
  )
}

export function renderClock(now: Date, device?: string) {
  const time = now.toLocaleTimeString('en', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  text('clock', time)
  text('device', [device, time].filter(Boolean).join(' · '))
}
