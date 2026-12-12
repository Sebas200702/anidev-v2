/**
 * Builds a WebVTT chapters document from skip segments.
 *
 * @module domains/player/engines/episode/chapters/vtt
 * @remarks
 * Cues are contiguous so the chapter slider has no holes: the stretches between
 * skip segments become "Part A", "Part B", ... Gaps shorter than
 * {@link EDGE_GAP_SECONDS} at the very start or end are absorbed into the
 * adjacent segment instead of producing a sliver-sized chapter.
 */
import type { SkipSegment } from '@anime/services/skip-times/skip-times-types'

/** Leading/trailing gaps shorter than this merge into the adjacent segment. */
export const EDGE_GAP_SECONDS = 5

const pad = (value: number, size: number): string =>
  String(value).padStart(size, '0')

/** Formats seconds as a WebVTT timestamp (`hh:mm:ss.mmm`). */
export const formatVttTime = (seconds: number): string => {
  const totalMs = Math.max(0, Math.round(seconds * 1000))
  const ms = totalMs % 1000
  const totalSeconds = Math.floor(totalMs / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)}.${pad(ms, 3)}`
}

/** One chapter of the timeline. */
export interface ChapterCue {
  readonly title: string
  readonly start: number
  readonly end: number
}

const partTitle = (index: number): string =>
  `Part ${String.fromCodePoint(65 + (index % 26))}`

/**
 * Chapters covering `[0, durationSeconds]`: skip segments plus the parts in
 * between. Empty when there are no usable segments.
 */
export const buildChapterCues = (
  segments: readonly SkipSegment[],
  durationSeconds: number
): ChapterCue[] => {
  const ordered = [...segments]
    .filter(
      (s) => s.endSeconds > s.startSeconds && s.startSeconds < durationSeconds
    )
    .sort((a, b) => a.startSeconds - b.startSeconds)
  if (
    ordered.length === 0 ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    return []
  }

  const cues: ChapterCue[] = []
  let cursor = 0
  let part = 0

  ordered.forEach((segment, index) => {
    let start = Math.max(segment.startSeconds, cursor)
    const end = Math.min(segment.endSeconds, durationSeconds)
    if (index === 0 && start < EDGE_GAP_SECONDS) start = 0
    if (start > cursor) {
      cues.push({ title: partTitle(part++), start: cursor, end: start })
    }
    if (end > start) {
      cues.push({ title: segment.kind, start, end })
      cursor = end
    }
  })

  const remaining = durationSeconds - cursor
  if (remaining > 0) {
    const last = cues.at(-1)
    if (remaining < EDGE_GAP_SECONDS && last) {
      cues[cues.length - 1] = { ...last, end: durationSeconds }
    } else {
      cues.push({ title: partTitle(part), start: cursor, end: durationSeconds })
    }
  }

  return cues
}

/**
 * Returns a WebVTT chapters document covering `[0, durationSeconds]`, or an
 * empty string when there are no usable segments (no chapters track needed).
 */
export const buildChaptersVtt = (
  segments: readonly SkipSegment[],
  durationSeconds: number
): string => {
  const cues = buildChapterCues(segments, durationSeconds)
  if (cues.length === 0) return ''
  const body = cues
    .map(
      (cue) =>
        `${formatVttTime(cue.start)} --> ${formatVttTime(cue.end)}\n${cue.title}`
    )
    .join('\n\n')
  return `WEBVTT\n\n${body}\n`
}
