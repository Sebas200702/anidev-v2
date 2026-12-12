/**
 * Subtitle cue text and layout for the DOM overlay (E11).
 *
 * @module domains/player/utils/subtitle-cues/util
 * @remarks
 * Pure: it reads the WebVTT cue settings (`line`, `position`, `size`,
 * `align`) and the cue markup, and returns plain data the renderer turns into
 * DOM nodes. Only `<i>`, `<b>` and `<u>` survive; every other tag is dropped,
 * so cue text can never inject markup.
 */
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import type { SubtitleStyle } from '@player/types'
import { bottomPercent } from '../subtitle-style/util'
import {
  CUE_ENTITIES,
  LINE_STEP_PERCENT,
  TOP_MARGIN_PERCENT,
} from './constants'
import type { CueLayout, CueLike, CueRun, LaidOutCues } from './types'

const decode = (text: string): string =>
  text.replace(
    /&(?:amp|lt|gt|nbsp|lrm|rlm|quot);/g,
    (entity) => CUE_ENTITIES[entity] ?? entity
  )

/** Splits cue markup into lines of styled text runs. */
export const parseCueText = (text: string): CueRun[][] => {
  const lines: CueRun[][] = [[]]
  const open = { i: 0, b: 0, u: 0 }
  for (const token of text.split(/(<[^>]*>)/)) {
    if (token.startsWith('<') && token.endsWith('>')) {
      const tag = /^<(\/?)([a-z]+)/i.exec(token)
      const name = tag?.[2]?.toLowerCase()
      if (name === 'i' || name === 'b' || name === 'u')
        open[name] = Math.max(0, open[name] + (tag?.[1] ? -1 : 1))
      continue
    }
    token.split('\n').forEach((part, index) => {
      if (index > 0) lines.push([])
      const value = decode(part)
      if (value)
        lines[lines.length - 1]?.push({
          text: value,
          isItalic: open.i > 0,
          isBold: open.b > 0,
          isUnderline: open.u > 0,
        })
    })
  }
  return lines
}

const alignOf = (align: string): 'left' | 'center' | 'right' => {
  if (align === 'left' || align === 'start') return 'left'
  return align === 'right' || align === 'end' ? 'right' : 'center'
}

const horizontal = (cue: CueLike, textAlign: 'left' | 'center' | 'right') => {
  const width = Math.min(Math.max(cue.size, 1), 100)
  const at = cue.position === 'auto' ? undefined : cue.position
  const raw =
    textAlign === 'left'
      ? (at ?? 0)
      : textAlign === 'right'
        ? (at ?? 100) - width
        : (at ?? 50) - width / 2
  return { width, left: Math.min(Math.max(raw, 0), 100 - width) }
}

const anchorOf = (cue: CueLike & { line: number }, style: SubtitleStyle) => {
  if (!cue.snapToLines) return { edge: 'top' as const, offset: cue.line }
  if (cue.line >= 0)
    return {
      edge: 'top' as const,
      offset: TOP_MARGIN_PERCENT + cue.line * LINE_STEP_PERCENT,
    }
  return {
    edge: 'bottom' as const,
    offset: bottomPercent(style.position) + (-cue.line - 1) * LINE_STEP_PERCENT,
  }
}

/**
 * Lays out the active cues.
 *
 * @param cues - Active cues of the subtitle track
 * @param style - Viewer style, for the default bottom offset of snapped lines
 * @returns `stacked` cues (automatic line, drawn bottom-up at the style
 * position) and `placed` cues (explicit line, anchored from an edge)
 */
export const layoutCues = (
  cues: readonly CueLike[],
  style: SubtitleStyle = DEFAULT_SUBTITLE_STYLE
): LaidOutCues => {
  const stacked: CueLayout[] = []
  const placed: CueLayout[] = []
  for (const cue of cues) {
    const textAlign = alignOf(cue.align)
    const box = {
      lines: parseCueText(cue.text),
      textAlign,
      ...horizontal(cue, textAlign),
    }
    if (cue.line === 'auto')
      stacked.push({ ...box, anchor: { edge: 'bottom', offset: 0 } })
    else
      placed.push({
        ...box,
        anchor: anchorOf({ ...cue, line: cue.line }, style),
      })
  }
  return { stacked, placed }
}
