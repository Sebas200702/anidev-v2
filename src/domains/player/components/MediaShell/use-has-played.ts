/**
 * Whether the current item has really played yet.
 *
 * @module domains/player/components/MediaShell/use-has-played
 * @remarks
 * The poster covers the frame until the item first plays: an element that is
 * ready, seeked to the resume point or paused shows a frame, not the poster.
 * The flag flips only when the video element itself plays and paints (a store
 * `playing` that the browser's autoplay policy blocks never counts), is per
 * item, survives pauses and navigations of the persisted layer, and resets
 * when the queue moves to another item.
 */
import type { PlaybackStatus } from '@player/types'
import { watchFirstPlay } from '@player/utils/frame-visibility'
import { type RefObject, useEffect, useState } from 'react'

/** `true` once `uid` played on screen; `false` again for any other item. */
export const useHasPlayed = (
  uid: string | undefined,
  status: PlaybackStatus,
  surfaceRef: RefObject<HTMLElement | null>
): boolean => {
  const [playedUid, setPlayedUid] = useState<string | undefined>()
  useEffect(() => {
    const surface = surfaceRef.current
    if (uid === undefined || status !== 'playing' || !surface) return
    return watchFirstPlay(surface, () => setPlayedUid(uid))
  }, [uid, status, surfaceRef])
  return uid !== undefined && playedUid === uid
}
