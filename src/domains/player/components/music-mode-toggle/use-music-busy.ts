/**
 * Whether the music session is waiting (stalled data or a mode switch).
 *
 * @module domains/player/components/music-mode-toggle/use-music-busy
 */
import { isMusicBusy } from '@player/components/MusicVideoSurface/MusicBufferingOverlay'
import { useMusicSession } from '@player/engines/audio/session'

/** `true` while the music element buffers or a switch loads; for the play buttons. */
export const useIsMusicBusy = (): boolean => useMusicSession(isMusicBusy)
