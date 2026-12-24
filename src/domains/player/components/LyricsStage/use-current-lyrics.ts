/**
 * Lyrics of the track that is current, through the cut of its playing version.
 *
 * @module domains/player/components/LyricsStage/use-current-lyrics
 */
import { useMusicSession } from '@player/engines/audio/session'
import { useCurrentItem } from '@player/stores/use-player-store'
import { useLyrics } from './use-lyrics'

/**
 * @param isEnabled - `false` skips the request (nothing shows the lyrics)
 * @returns The lyrics state plus the track id, `undefined` when not a track
 */
export const useCurrentLyrics = (isEnabled = true) => {
  const item = useCurrentItem()
  const session = useMusicSession((state) => state)
  const musicId =
    isEnabled && item?.kind === 'music' ? item.payload.musicId : undefined
  const version = session.version ?? session.defaultVersion
  const lyrics = useLyrics(
    musicId,
    version === undefined ? undefined : session.versionIds[version]
  )
  return { ...lyrics, musicId, mode: session.mode, item }
}
