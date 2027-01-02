/**
 * The segmented timeline and the seek preview.
 *
 * @module domains/player/components/cast-tv/timeline
 */
import type { TvModel, TvView } from '@player/cast/tv-screen'
import type { StoryboardCue } from '@player/engines/episode/previews/types'
import { pickPreview } from '@player/engines/episode/previews/util'
import { clock, each, show, text, width } from './dom'

/** Contiguous ranges covering the video; skippable ones are tinted. */
const rangesOf = ({ duration, episode }: TvModel) => {
  const ranges: { start: number; end: number; isSkip: boolean }[] = []
  let at = 0
  const skips = [...(episode?.skips ?? [])].sort((a, b) => a.start - b.start)
  for (const skip of skips) {
    const end = Math.min(skip.end, duration)
    if (skip.start < at || end <= skip.start) continue
    if (skip.start > at)
      ranges.push({ start: at, end: skip.start, isSkip: false })
    ranges.push({ start: skip.start, end, isSkip: true })
    at = end
  }
  if (duration > at) ranges.push({ start: at, end: duration, isSkip: false })
  return ranges
}

function renderSegments(model: TvModel) {
  const ranges = rangesOf(model)
  each('segments', (host) => {
    if (host.childElementCount !== ranges.length)
      host.replaceChildren(
        ...ranges.map(() => {
          const segment = document.createElement('div')
          segment.append(document.createElement('i'))
          return segment
        })
      )
    ranges.forEach(({ start, end, isSkip }, index) => {
      const segment = host.children[index] as HTMLElement
      const fill = segment.firstElementChild as HTMLElement
      segment.className = `relative min-w-0 basis-0 ${isSkip ? 'bg-brand-300/30' : 'bg-neutral-700'}`
      segment.style.flexGrow = String(end - start)
      fill.className = `absolute inset-y-0 left-0 ${isSkip ? 'bg-brand-600' : 'bg-brand-300'}`
      const ratio = (model.position - start) / (end - start)
      fill.style.width = `${Math.min(Math.max(ratio, 0), 1) * 100}%`
    })
  })
}

function renderFrame(cue: StoryboardCue | undefined) {
  show('thumb', Boolean(cue))
  if (!cue) return
  each('frame', (node) => {
    node.style.width = `${cue.width}px`
    node.style.height = `${cue.height}px`
    node.style.backgroundImage = `url("${encodeURI(decodeURI(cue.url))}")`
    node.style.backgroundPosition = `-${cue.x}px -${cue.y}px`
    const box = node.parentElement?.clientWidth ?? cue.width
    node.style.transform = `scale(${box / cue.width})`
  })
}

export function renderTimeline(
  model: TvModel,
  view: TvView,
  cues: readonly StoryboardCue[]
) {
  // While the viewer chooses, the bar shows the mark, not the video.
  const at = view.screen === 'seeking' ? (view.aimTo ?? 0) : model.position
  const ratio = model.duration ? at / model.duration : 0
  const left = `${Math.min(ratio, 1) * 100}%`
  show('bar', model.ui.progressBar)
  renderSegments(model)
  each('knob', (node) => {
    node.style.left = left
  })
  text('time', clock(at))
  text('total', `/ ${clock(model.duration)}`)
  show('is-paused', view.screen === 'paused')
  show('is-running', view.screen !== 'paused')
  const { viewer, sender = 'phone' } = model.ui
  text('from', `From ${viewer ? `${viewer}’s` : 'your'} ${sender}`)
  show('seek', view.screen === 'seeking')
  if (view.screen !== 'seeking') return
  const delta = Math.round(view.seekDelta ?? 0)
  const signed = `${delta < 0 ? '−' : '+'}${Math.abs(delta)}s`
  text('seek-label', `${clock(at)} · ${signed} · OK`)
  each('seek', (node) => {
    node.style.left = left
  })
  renderFrame(pickPreview(cues, at))
  width('skip-progress', 0)
}
