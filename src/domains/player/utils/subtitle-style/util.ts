/**
 * Subtitle style: CSS mapping and validation of stored values (E11).
 *
 * @module domains/player/utils/subtitle-style/util
 */
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import type { SubtitleStyle } from '@player/types'
import {
  BASE_SIZE_CQW,
  COLOR_VALUE,
  FONT_FAMILY,
  MAX_BOTTOM_PERCENT,
  MIN_BOTTOM_PERCENT,
  MIN_FONT_PX,
  OUTLINE_PX,
  SIZE_RANGE,
  SUBTITLE_COLORS,
  SUBTITLE_FONTS,
  SUBTITLE_OUTLINES,
} from './constants'

/** CSS declarations of the subtitle text box. */
export interface SubtitleCss {
  fontFamily: string
  fontSize: string
  color: string
  backgroundColor: string
  textShadow: string
  /** Offset from the bottom edge of the video. */
  bottom: string
}

const OUTLINE_COLOR = 'rgb(0 0 0)'

const outlineShadow = (px: number): string => {
  if (px === 0) return 'none'
  return [
    [-px, -px],
    [px, -px],
    [-px, px],
    [px, px],
  ]
    .map(([x, y]) => `${x}px ${y}px 0 ${OUTLINE_COLOR}`)
    .join(', ')
}

/** Bottom offset, in percent of the video height, of a slider value. */
export const bottomPercent = (position: number): number =>
  MIN_BOTTOM_PERCENT +
  (Math.min(Math.max(position, 0), 100) / 100) *
    (MAX_BOTTOM_PERCENT - MIN_BOTTOM_PERCENT)

/** CSS of a style; sizes follow the video width through container units. */
export const styleToCss = (style: SubtitleStyle): SubtitleCss => ({
  fontFamily: FONT_FAMILY[style.font],
  fontSize: `max(${MIN_FONT_PX}px, ${+((style.size / 100) * BASE_SIZE_CQW).toFixed(2)}cqw)`,
  color: COLOR_VALUE[style.color],
  backgroundColor: `rgb(0 0 0 / ${style.backgroundOpacity})`,
  textShadow: outlineShadow(OUTLINE_PX[style.outline]),
  bottom: `${+bottomPercent(style.position).toFixed(2)}%`,
})

type Raw = Record<string, unknown>

const oneOf = <T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T
): T => (options.includes(value as T) ? (value as T) : fallback)

const inRange = (
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback

/** Valid style from stored JSON; each invalid field falls back alone. */
export const sanitizeSubtitleStyle = (raw: Raw): SubtitleStyle => {
  const defaults = DEFAULT_SUBTITLE_STYLE
  return {
    font: oneOf(raw.font, SUBTITLE_FONTS, defaults.font),
    size: inRange(raw.size, SIZE_RANGE.min, SIZE_RANGE.max, defaults.size),
    color: oneOf(raw.color, SUBTITLE_COLORS, defaults.color),
    backgroundOpacity: inRange(
      raw.backgroundOpacity,
      0,
      1,
      defaults.backgroundOpacity
    ),
    outline: oneOf(raw.outline, SUBTITLE_OUTLINES, defaults.outline),
    position: inRange(raw.position, 0, 100, defaults.position),
  }
}
