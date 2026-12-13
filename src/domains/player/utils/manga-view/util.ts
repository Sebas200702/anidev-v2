/**
 * Display strings and input mapping of the manga reader.
 *
 * @module domains/player/utils/manga-view/util
 */
import { buildSpreads } from '@player/engines/manga/reading'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import type { MangaPage } from '@player/manga-sources'

/** Step requested by a tap or a key. */
export type NavAction = 'next' | 'previous'

/** What a tap on the page does. */
export type TapZone = NavAction | 'menu'

const pad3 = (value: number) => String(value).padStart(3, '0')

const describeRange = (first?: number, last?: number): string => {
  if (first === undefined || last === undefined) return pad3(0)
  if (first === last) return pad3(first + 1)
  return `${pad3(first + 1)}–${pad3(last + 1)}`
}

/**
 * Page counter as shown in the bar: `012 / 048` or `012–013 / 048`.
 *
 * @param indices - Zero-based page indices on screen
 * @param total - Page count of the chapter
 */
export const formatPageCounter = (
  indices: readonly number[],
  total: number
): string => {
  const first = indices[0]
  const last = indices.at(-1)
  return `${describeRange(first, last)} / ${pad3(total)}`
}

const MODE_LABELS: Partial<Record<ReadingMode, string>> = {
  double: 'DOUBLE',
  vertical: 'CONTINUOUS',
  horizontal: 'HORIZONTAL',
}

/** Input of {@link formatMetaLine}. */
export interface MetaLineInput {
  chapter: number
  language: string
  direction: ReadingDirection
  mode?: ReadingMode
}

/** Metadata line under the timeline: `CH. 118 · ES · RTL`. */
export const formatMetaLine = (input: MetaLineInput): string => {
  const direction = input.direction === 'vertical' ? 'VERT' : input.direction
  const parts = [
    `CH. ${input.chapter}`,
    input.language,
    direction,
    input.mode ? MODE_LABELS[input.mode] : undefined,
  ]
  return parts
    .filter((part): part is string => Boolean(part))
    .join(' · ')
    .toUpperCase()
}

/** Where the hero "next page" arrow points. */
export const getHeroDirection = (
  direction: ReadingDirection
): 'left' | 'right' | 'down' => {
  if (direction === 'rtl') return 'left'
  return direction === 'ltr' ? 'right' : 'down'
}

/** Tap zones are 30 / 40 / 30 and flip with the direction. */
export const resolveTapZone = (
  x: number,
  width: number,
  direction: ReadingDirection
): TapZone => {
  if (direction === 'vertical' || width <= 0) return 'menu'
  const ratio = x / width
  if (ratio >= 0.3 && ratio <= 0.7) return 'menu'
  const isRight = ratio > 0.7
  return isRight === (direction === 'ltr') ? 'next' : 'previous'
}

/** Direction-aware keyboard navigation; `null` for keys the reader ignores. */
export const resolveNavKey = (
  key: string,
  isShift: boolean,
  direction: ReadingDirection
): NavAction | null => {
  if (key === ' ') return isShift ? 'previous' : 'next'
  const isLtr = direction !== 'rtl'
  if (key === 'ArrowRight') return isLtr ? 'next' : 'previous'
  if (key === 'ArrowLeft') return isLtr ? 'previous' : 'next'
  if (key === 'ArrowDown' || key === 'PageDown') return 'next'
  if (key === 'ArrowUp' || key === 'PageUp') return 'previous'
  return null
}

/** Zero-based pages on screen: the spread of `position` in double mode. */
export const getVisibleIndices = (
  position: number,
  mode: ReadingMode,
  pages: readonly MangaPage[]
): number[] => {
  if (mode !== 'double') return [position]
  return buildSpreads(pages).find((s) => s.includes(position)) ?? [position]
}

/** Page count of each track section (one per spread in double mode). */
export const getSections = (
  mode: ReadingMode,
  pages: readonly MangaPage[]
): number[] =>
  mode === 'double'
    ? buildSpreads(pages).map((spread) => spread.length)
    : pages.map(() => 1)
