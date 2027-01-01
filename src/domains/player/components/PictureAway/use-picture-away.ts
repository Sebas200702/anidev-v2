/**
 * Whether the video plays somewhere else than the page's picture area.
 *
 * @module domains/player/components/PictureAway/use-picture-away
 * @remarks
 * The controls drawn over the picture sit above the media layer, so they must
 * step aside or they take the clicks meant for the stage's way back.
 */
import { useIsCasting } from '@player/cast/state'
import { useIsPipOpen } from '@player/engines/episode/pip'

/** `true` while a TV or a floating window shows the video. */
export const useIsPictureAway = (): boolean => {
  const isCasting = useIsCasting()
  const isPipOpen = useIsPipOpen()
  return isCasting || isPipOpen
}
