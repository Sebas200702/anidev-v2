/**
 * Cast `TextTrackStyle` of an app subtitle style.
 *
 * @module domains/player/cast/backends/google-text-style
 * @remarks
 * Sent on load (`MediaInfo.textTrackStyle`) and while playing
 * (`EditTracksInfoRequest`). Field names follow the Web Sender reference
 * (`chrome.cast.media.TextTrackStyle`). Only what the style defines is set;
 * the window and `fontFamily` stay unset, so the receiver keeps its own. A
 * value the tables do not know is left unset: the receiver default applies.
 */
import type { CastTextStyle } from '@player/cast/types'
import type { CastGlobals, TextTrackStyleLike } from './sdk-types'

/** SDK text track style of `style`. */
export const toSdkTextStyle = (
  globals: CastGlobals,
  style: CastTextStyle
): TextTrackStyleLike => {
  const { TextTrackStyle, TextTrackEdgeType, TextTrackFontGenericFamily } =
    globals.chrome.cast.media
  const edgeTypes = {
    none: TextTrackEdgeType.NONE,
    outline: TextTrackEdgeType.OUTLINE,
    dropShadow: TextTrackEdgeType.DROP_SHADOW,
  }
  const families = {
    'sans-serif': TextTrackFontGenericFamily.SANS_SERIF,
    serif: TextTrackFontGenericFamily.SERIF,
    monospace: TextTrackFontGenericFamily.MONOSPACED_SANS_SERIF,
  }
  const sdkStyle = new TextTrackStyle()
  sdkStyle.fontScale = style.fontScale
  sdkStyle.foregroundColor = style.foregroundColor
  sdkStyle.backgroundColor = style.backgroundColor
  if (edgeTypes[style.edgeType]) sdkStyle.edgeType = edgeTypes[style.edgeType]
  if (style.edgeColor) sdkStyle.edgeColor = style.edgeColor
  if (families[style.fontFamily])
    sdkStyle.fontGenericFamily = families[style.fontFamily]
  return sdkStyle
}
