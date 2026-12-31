/**
 * Text of the docked episode bar: metadata line and ticket values.
 *
 * @module domains/player/utils/episode-bar/util
 * @remarks
 * Plain product copy in Spanish: never servers, sources, requests or timers.
 */
import { clientText } from '@shared/i18n/translate/client'
import { formatClock } from '@player/utils/format-time'

const CHAPTER_LABELS: Record<string, string> = {
  opening: 'Opening',
  ending: 'Ending',
  recap: 'Recap',
}

/** Name of a skippable chapter, `undefined` for plain parts. */
export const chapterLabel = (title: string): string | undefined => {
  const label = CHAPTER_LABELS[title.toLowerCase()]
  return label && clientText(label)
}

/** `1080` becomes `1080P`; unknown becomes `AUTO`. */
const qualityLabel = (height: number | null): string =>
  height ? `${height}P` : clientText('AUTO')

/** Value of the CALIDAD ticket: the pinned height, or AUTO. */
export const qualityTicket = (quality: 'auto' | number): string =>
  quality === 'auto' ? clientText('AUTO') : qualityLabel(quality)

/** Value of the language ticket, e.g. `SUB · ES`. */
export const languageTicket = (
  option: { kind: string; language: string } | undefined
): string =>
  option
    ? `${option.kind.toUpperCase()} · ${option.language.split('-')[0]?.toUpperCase()}`
    : '—'

/** Inputs of {@link buildDetail}. */
export interface DetailInput {
  status: string
  isBuffering: boolean
  height: number | null
  /** Skippable chapter the playhead is inside, with its end time. */
  segment?: { title: string; end: number }
  nextTitle?: string
  /** The server refused it: an error that is not a failure. */
  isNotAired?: boolean
}

/**
 * Right side of the metadata line: segment jump, state or next episode.
 *
 * @example
 * buildDetail({ status: 'playing', isBuffering: false, height: 1080,
 *   segment: { title: 'Opening', end: 96 } }) // 'OPENING · SKIP TO 01:36'
 */
export const buildDetail = (input: DetailInput): string | undefined => {
  const { status, isBuffering, height, segment, nextTitle } = input
  if (status === 'error')
    return input.isNotAired
      ? clientText('Not aired yet')
      : clientText("Couldn't play")
  if (status === 'loading' || isBuffering)
    return clientText('Loading… · {detail}', { detail: qualityLabel(height) })
  if (status === 'paused') return clientText('Paused')
  const label = segment ? chapterLabel(segment.title) : undefined
  if (segment && label)
    return clientText('{label} · skip to {time}', {
      label,
      time: formatClock(segment.end),
    })
  return nextTitle
    ? clientText('Next · {title}', { title: nextTitle })
    : undefined
}

/** Left side of the metadata line: `S · E3 — Title`. */
export const buildHeadline = (
  number: number,
  title: string,
  anime?: string
): string =>
  [anime, `E${String(number).padStart(2, '0')} — ${title}`]
    .filter(Boolean)
    .join(' · ')

/** One chapter as the bar needs it. */
export interface BarChapter {
  title: string
  start: number
  end: number
}

/** Timeline sections derived from the chapters. */
export interface BarSections {
  /** Fractions of the track, adding up to 1 (`[1]` without chapters). */
  sections: number[]
  /** Indices of skippable sections. */
  skippable: number[]
  /** Section that holds the playhead. */
  activeSection?: number
  /** The skippable chapter the playhead is inside. */
  segment?: BarChapter
}

/** Splits the track by chapters and locates the playhead. */
export const buildSections = (
  chapters: readonly BarChapter[],
  duration: number,
  position: number
): BarSections => {
  if (chapters.length === 0 || duration <= 0)
    return { sections: [1], skippable: [] }
  const sections = chapters.map(({ start, end }) => (end - start) / duration)
  const skippable = chapters.flatMap(({ title }, index) =>
    chapterLabel(title) ? [index] : []
  )
  const activeSection = chapters.findIndex(
    ({ start, end }) => position >= start && position < end
  )
  const active = chapters[activeSection]
  return {
    sections,
    skippable,
    activeSection: activeSection >= 0 ? activeSection : undefined,
    segment: active && chapterLabel(active.title) ? active : undefined,
  }
}
