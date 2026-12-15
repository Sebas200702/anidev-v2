/**
 * Whether a song can play.
 *
 * @module domains/music/utils/song-playable/util
 */
import type { MusicDetails } from '@music/types'

/**
 * A song plays only with a theme version (a `music_version` row): its audio
 * and video files are resolved on demand from that version. Without one the
 * song stays visible, but nothing is loaded into the player.
 *
 * @example
 * if (!isSongPlayable(details)) renderUnavailable()
 */
export const isSongPlayable = ({ versions }: Pick<MusicDetails, 'versions'>) =>
  versions.length > 0
