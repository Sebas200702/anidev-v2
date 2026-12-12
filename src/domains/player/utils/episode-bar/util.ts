/**
 * Text of the docked episode bar: metadata line and ticket values.
 *
 * @module domains/player/utils/episode-bar/util
 * @remarks
 * Plain product copy in Spanish: never servers, sources, requests or timers.
 */
import { formatClock } from '@player/utils/format-time'

const CHAPTER_LABELS: Record<string, string> = {
  opening: 'Apertura',
  ending: 'Créditos',
  recap: 'Resumen',
}

/** Spanish name of a skippable chapter, `undefined` for plain parts. */
export const chapterLabel = (title: string): string | undefined =>
  CHAPTER_LABELS[title.toLowerCase()]

/** `1080` becomes `1080P`; unknown becomes `AUTO`. */
export const qualityLabel = (height: number | null): string =>
  height ? `${height}P` : 'AUTO'

/** Value of the CALIDAD ticket: the pinned height, or AUTO. */
export const qualityTicket = (quality: 'auto' | number): string =>
  quality === 'auto' ? 'AUTO' : qualityLabel(quality)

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
}

/**
 * Right side of the metadata line: segment jump, state or next episode.
 *
 * @example
 * buildDetail({ status: 'playing', isBuffering: false, height: 1080,
 *   segment: { title: 'Opening', end: 96 } }) // 'APERTURA · SALTAR A 01:36'
 */
export const buildDetail = (input: DetailInput): string | undefined => {
  const { status, isBuffering, height, segment, nextTitle } = input
  if (status === 'error') return 'No se pudo reproducir'
  if (status === 'loading' || isBuffering)
    return `Cargando… · ${qualityLabel(height)}`
  if (status === 'paused') return 'En pausa'
  const label = segment ? chapterLabel(segment.title) : undefined
  if (segment && label) return `${label} · saltar a ${formatClock(segment.end)}`
  return nextTitle ? `Siguiente · ${nextTitle}` : undefined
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
