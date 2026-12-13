/**
 * Storyboard parsing and preview source selection (E10).
 *
 * @module domains/player/engines/episode/previews/util
 */
import type { PreviewChoiceInput, PreviewSource, StoryboardCue } from './types'

const TIME = /(?:(\d{1,4}):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?/
const RANGE = new RegExp(String.raw`^\s*${TIME.source}\s*-->\s*${TIME.source}`)

const seconds = (h = '0', m = '0', s = '0', ms = '0'): number =>
  Number(h) * 3600 +
  Number(m) * 60 +
  Number(s) +
  Number(ms.padEnd(3, '0')) / 1000

/**
 * Parses a WebVTT storyboard: every block holds a time range and a sprite
 * URL with a `#xywh=x,y,w,h` rectangle.
 *
 * @param text - The `.vtt` file
 * @param baseUrl - URL of the file, to resolve relative sprite paths
 * @returns Frames in file order; blocks without a rectangle are skipped
 */
export const parseStoryboardVtt = (
  text: string,
  baseUrl: string
): StoryboardCue[] => {
  const cues: StoryboardCue[] = []
  for (const block of text.split(/\r?\n\r?\n/)) {
    const lines = block.split(/\r?\n/).filter(Boolean)
    const at = lines.findIndex((line) => line.includes('-->'))
    const range = at >= 0 ? RANGE.exec(lines[at] ?? '') : null
    const target = lines[at + 1]?.trim()
    if (!range || !target) continue
    const [path, fragment] = target.split('#')
    const rect = /xywh=(\d+),(\d+),(\d+),(\d+)/.exec(fragment ?? '')
    if (!path || !rect) continue
    cues.push({
      start: seconds(range[1], range[2], range[3], range[4]),
      end: seconds(range[5], range[6], range[7], range[8]),
      url: new URL(path, baseUrl).href,
      x: Number(rect[1]),
      y: Number(rect[2]),
      width: Number(rect[3]),
      height: Number(rect[4]),
    })
  }
  return cues
}

/**
 * The frame that covers `time`: the first one before it starts, the last one
 * after it ends.
 *
 * @param cues - Frames sorted by start (file order)
 */
export const pickPreview = (
  cues: readonly StoryboardCue[],
  time: number
): StoryboardCue | undefined => {
  if (cues.length === 0) return undefined
  let low = 0
  let high = cues.length - 1
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if ((cues[mid]?.start ?? 0) <= time) low = mid
    else high = mid - 1
  }
  return cues[low]
}

/** Storyboard first, then a hidden low-quality video, then no preview. */
export const choosePreviewSource = ({
  cues,
  video,
  isDataSaver,
}: PreviewChoiceInput): PreviewSource => {
  if (cues.length > 0) return { kind: 'storyboard', cues }
  if (video && !isDataSaver) return { kind: 'video', video }
  return { kind: 'none' }
}

/** A throttled seek: `cancel` drops the value waiting for its turn. */
export interface SeekThrottle {
  (time: number): void
  cancel(): void
}

/**
 * Leading-and-trailing throttle: the first value runs at once, later ones
 * collapse into the last, applied when the interval ends.
 */
export const createSeekThrottle = (
  apply: (time: number) => void,
  intervalMs: number
): SeekThrottle => {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: number | undefined
  const release = () => {
    timer = undefined
    if (pending === undefined) return
    const next = pending
    pending = undefined
    run(next)
  }
  const run = (time: number) => {
    apply(time)
    timer = setTimeout(release, intervalMs)
  }
  const throttled = ((time: number) => {
    if (timer === undefined) run(time)
    else pending = time
  }) as SeekThrottle
  throttled.cancel = () => {
    pending = undefined
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  return throttled
}
