/**
 * Decides what the skip button does for the active chapter.
 *
 * @module domains/player/engines/episode/chapters/skip-action
 * @remarks
 * An ending that runs to the end of the video has nothing left to watch after
 * it, so when a next episode exists the button goes there instead of seeking to
 * the last frame.
 */

import { clientText } from '@shared/i18n/translate/client'

/** An ending within this many seconds of the media end counts as "to the end". */
const END_OF_MEDIA_TOLERANCE_SECONDS = 2

export type SkipAction =
  | { readonly kind: 'seek'; readonly label: string; readonly to: number }
  | {
      readonly kind: 'next-episode'
      readonly label: string
      readonly href: string
    }

export const resolveSkipAction = (
  chapter: { text: string; endTime: number },
  mediaDuration: number,
  nextEpisodeHref?: string
): SkipAction => {
  const runsToTheEnd =
    mediaDuration > 0 &&
    chapter.endTime >= mediaDuration - END_OF_MEDIA_TOLERANCE_SECONDS
  if (
    nextEpisodeHref &&
    runsToTheEnd &&
    chapter.text.toLowerCase() === 'ending'
  ) {
    return {
      kind: 'next-episode',
      label: clientText('Next episode'),
      href: nextEpisodeHref,
    }
  }
  return {
    kind: 'seek',
    label: clientText('Skip {segment}', { segment: clientText(chapter.text) }),
    to: chapter.endTime,
  }
}
