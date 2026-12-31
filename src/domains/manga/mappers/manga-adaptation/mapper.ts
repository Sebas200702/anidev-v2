/**
 * Reads the published `animeStart` / `animeEnd` texts into ranges.
 *
 * @module domains/manga/mappers/manga-adaptation/mapper
 * @remarks
 * MangaUpdates writes one line per adaptation, `Vol 3, Chap 0-9 (Golden Age
 * Arc)`, separated by newlines, `<br>` or ` / `, with free remarks between
 * them. Anything that does not pair up cleanly is shown as published.
 */
import { clientText } from '@shared/i18n/translate/client'
import type {
  AdaptationPoint,
  AdaptationRange,
  MangaAdaptationView,
} from './types'

const LINE_BREAK = /\r?\n|<br\s*\/?>| \/ /i
const ENTRY = /^Vol\.?\s*(\d+(?:\.\d+)?)\s*,\s*([^()]+?)\s*(?:\(([^)]*)\))?$/i

interface Entry extends AdaptationPoint {
  label?: string
  note?: string
}

const toLines = (text: string | null | undefined): string[] =>
  (text ?? '')
    .split(LINE_BREAK)
    .map((line) => line.trim())
    .filter(Boolean)

/** Entries with their remarks; a remark after the last one is a footnote. */
const parse = (lines: string[]) => {
  const entries: Entry[] = []
  let pending: string[] = []
  for (const line of lines) {
    const match = ENTRY.exec(line)
    if (!match) {
      pending.push(line)
      continue
    }
    const previous = entries.at(-1)
    if (previous && pending.length) previous.note = pending.join(' · ')
    else if (pending.length) return { entries: [], footnote: undefined }
    pending = []
    const [, volume, chapter, label] = match
    entries.push({
      volume: Number(volume),
      chapter: chapter ?? '',
      label: label?.trim() || undefined,
    })
  }
  return { entries, footnote: pending.join(' · ') || undefined }
}

const labelOf = (start: Entry, end: Entry, index: number): string => {
  if (start.label && end.label && start.label !== end.label) {
    return `${start.label} → ${end.label}`
  }
  return (
    start.label ??
    end.label ??
    clientText('Adaptation {number}', { number: index + 1 })
  )
}

const percent = (value: number): number => Math.round(value * 1000) / 10

/**
 * @param animeStart - Published start text
 * @param animeEnd - Published end text
 * @returns The section to draw, or `undefined` when neither text exists
 */
export const mapMangaAdaptation = (
  animeStart: string | null | undefined,
  animeEnd: string | null | undefined
): MangaAdaptationView | undefined => {
  const starts = toLines(animeStart)
  const ends = toLines(animeEnd)
  if (starts.length + ends.length === 0) return undefined
  const from = parse(starts)
  const to = parse(ends)
  const count = from.entries.length
  const pairs = count >= 2 && count === to.entries.length
  const ordered =
    pairs &&
    from.entries.every(
      (start, index) => (to.entries[index]?.volume ?? 0) >= start.volume
    )
  if (!ordered) return { kind: 'raw', starts, ends }

  const volumes = Math.max(...to.entries.map(({ volume }) => volume))
  const ranges = from.entries.map((start, index): AdaptationRange => {
    const end = to.entries[index] as Entry
    const note = [start.note, end.note].filter(Boolean).join(' · ')
    return {
      label: labelOf(start, end, index),
      start: { volume: start.volume, chapter: start.chapter },
      end: { volume: end.volume, chapter: end.chapter },
      ...(note ? { note } : {}),
      left: percent((start.volume - 1) / volumes),
      width: percent((end.volume - start.volume + 1) / volumes),
    }
  })
  const footnote = [from.footnote, to.footnote].filter(Boolean).join(' · ')
  return { kind: 'ranges', ranges, volumes, ...(footnote && { footnote }) }
}
