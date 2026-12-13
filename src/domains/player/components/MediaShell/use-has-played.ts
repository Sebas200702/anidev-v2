/**
 * Whether the current item has been played yet.
 *
 * @module domains/player/components/MediaShell/use-has-played
 * @remarks
 * The poster covers the frame until the item first plays: an element that is
 * ready but never played shows a black frame, not the picture. The flag is
 * per item, so it survives pauses and client navigations of the persisted
 * layer and resets when the queue moves to another item.
 */
import type { PlaybackStatus } from '@player/types'
import { useEffect, useState } from 'react'

/** `true` once `uid` reached `playing`; `false` again for any other item. */
export const useHasPlayed = (
  uid: string | undefined,
  status: PlaybackStatus
): boolean => {
  const [playedUid, setPlayedUid] = useState<string | undefined>()
  useEffect(() => {
    if (uid !== undefined && status === 'playing') setPlayedUid(uid)
  }, [uid, status])
  return uid !== undefined && playedUid === uid
}
