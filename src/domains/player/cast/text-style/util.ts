/**
 * Maps the app subtitle style to the style a Cast receiver draws.
 *
 * @module domains/player/cast/text-style/util
 * @remarks
 * Cast `TextTrackStyle` has no equivalent of the app's edge width
 * (`outline` thin/medium/thick) or of the vertical `position`, so those are
 * omitted: the receiver keeps its own edge thickness and bottom placement.
 * A value the tables do not know degrades to the overlay default.
 */
import type { SubtitleStyle } from '@player/types'
import type { CastTextStyle } from '@player/cast/types'
import {
  BACKGROUND_HEX,
  EDGE_HEX,
  FONT_FAMILY_BY_FONT,
  FOREGROUND_HEX,
} from './constants'

/** Two hex digits of `opacity` (0-1). */
const alphaHex = (opacity: number): string =>
  Math.round(Math.min(Math.max(opacity, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0')

const edgeOf = (
  style: SubtitleStyle
): Pick<CastTextStyle, 'edgeType' | 'edgeColor'> => {
  if (style.outline === 'none') return { edgeType: 'none' }
  return {
    edgeType: style.edge === 'shadow' ? 'dropShadow' : 'outline',
    edgeColor: `${EDGE_HEX[style.edgeColor] ?? EDGE_HEX.black}ff`,
  }
}

/** Receiver text style of the app `style`. */
export const toCastTextStyle = (style: SubtitleStyle): CastTextStyle => ({
  fontScale: +(style.size / 100).toFixed(2) || 1,
  foregroundColor: `${FOREGROUND_HEX[style.color] ?? FOREGROUND_HEX.white}ff`,
  backgroundColor: `${BACKGROUND_HEX}${alphaHex(style.backgroundOpacity)}`,
  fontFamily: FONT_FAMILY_BY_FONT[style.font] ?? 'sans-serif',
  ...edgeOf(style),
})
