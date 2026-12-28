/**
 * Minimal pop-up UI of the Document Picture-in-Picture window.
 *
 * @module domains/player/engines/episode/pip/ui
 * @remarks
 * A black stage that holds the video, the subtitle layer (drawn by the same
 * renderer as the page) and a small bar: back 10 s, play or pause, forward
 * 10 s and «volver a la página». Styles are copied from the page, so the
 * design tokens and utilities apply inside the window. Play and seek act on
 * the element directly; the player store follows its events.
 */
import { clientText } from '@shared/i18n/translate/client'
import { playerStore } from '@player/stores/use-player-store/store'
import { layoutCues, renderCues } from '@player/utils/subtitle-cues'
import { PIP_SKIP_SECONDS } from './constants'
import { episodeSessionStore } from '@player/engines/episode/session'
import { pipButton } from './button'
import type { PipWindowLike } from './types'

/** Copies the page's stylesheets into the pop-up document. */
const copyStyles = (from: Document, to: Document) => {
  for (const node of from.querySelectorAll('link[rel="stylesheet"], style'))
    to.head.append(node.cloneNode(true))
  to.documentElement.className = from.documentElement.className
}

/** Mounts the stage and controls; returns the stage the video moves into. */
export const buildPipUi = (
  win: PipWindowLike,
  video: HTMLVideoElement
): { stage: HTMLElement; dispose: () => void } => {
  const doc = win.document
  copyStyles(document, doc)
  doc.body.className = 'on-media m-0 overflow-hidden bg-shade'
  const stage = doc.createElement('div')
  stage.className = 'group relative h-screen w-screen bg-shade'
  const subtitles = doc.createElement('div')
  subtitles.className = 'pointer-events-none absolute inset-0 z-10'
  const bar = doc.createElement('div')
  bar.className =
    'absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-1 bg-linear-to-t from-surface/85 to-transparent px-2 pt-8 pb-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100'
  const skip = (seconds: number) => () => {
    video.currentTime = Math.max(0, video.currentTime + seconds)
  }
  const toggle = () => void (video.paused ? video.play() : video.pause())
  bar.append(
    pipButton(
      doc,
      'back',
      clientText('Rewind 10 seconds'),
      skip(-PIP_SKIP_SECONDS)
    ),
    pipButton(doc, 'toggle', clientText('Play or pause'), toggle),
    pipButton(
      doc,
      'forward',
      clientText('Forward 10 seconds'),
      skip(PIP_SKIP_SECONDS)
    ),
    pipButton(doc, 'close', clientText('Back to the page'), () => win.close())
  )
  stage.append(subtitles, bar)
  doc.body.append(stage)

  const draw = () => {
    const { cues } = episodeSessionStore.getState()
    const { subtitles: style } = playerStore.getState().prefs
    renderCues(subtitles, layoutCues(cues, style), style)
  }
  draw()
  const stopCues = episodeSessionStore.subscribe(draw)
  const stopPrefs = playerStore.subscribe((state, previous) => {
    if (state.prefs.subtitles !== previous.prefs.subtitles) draw()
  })
  return {
    stage,
    dispose: () => {
      stopCues()
      stopPrefs()
    },
  }
}
