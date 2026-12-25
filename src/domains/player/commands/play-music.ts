/**
 * "Play this track" action shared by the vanilla launchers.
 *
 * @module domains/player/commands/play-music
 * @remarks
 * The anime themes list and the quick-search modal both start a track from a
 * button that only knows its `/media/music/{id}/audio` URL. Pressing the
 * button of the track that is already current toggles play/pause; any other
 * track replaces the current one (`playNow`), or joins the queue with
 * `enqueue`. Either way a running 30 s preview ends first.
 */
import { playbackControls } from '@player/services/coordinator'
import { previewSlot } from '@player/services/preview'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  createMusicItem,
  type MusicItemInput,
  parseMusicId,
} from '@player/utils/music-item'
import { dispatch } from './dispatch'
import { prepareToPlay } from './prepare-to-play'

/** Options of {@link playMusic}. */
export interface PlayMusicOptions {
  /** Add to the end of the queue instead of playing now. */
  isEnqueue?: boolean
  /**
   * Wraps the start of a play, which waits while the viewer is asked about
   * the queue and never runs when the question is dismissed.
   */
  around?: (start: () => void) => void
}

/**
 * Plays, toggles or enqueues the track behind `input.audioUrl`.
 *
 * @returns `false` when the URL is not a track audio URL
 */
export const playMusic = (
  input: MusicItemInput,
  { isEnqueue = false, around = (start) => start() }: PlayMusicOptions = {}
): boolean => {
  const musicId = parseMusicId(input.audioUrl)
  if (musicId === undefined) return false
  // A real play ends a running 30 s preview without resuming the queue it
  // paused; an enqueue leaves the queue as it was, so the preview hands the
  // main player back.
  if (isEnqueue) previewSlot.stop()
  else previewSlot.dismiss()
  const current = selectCurrentItem(playerStore.getState())
  if (
    !isEnqueue &&
    current?.kind === 'music' &&
    current.payload.musicId === musicId
  ) {
    around(() => playbackControls.toggle())
    return true
  }
  const item = createMusicItem(input)
  if (!item) return false
  const start = () =>
    dispatch({ type: isEnqueue ? 'enqueue' : 'playNow', item })
  if (isEnqueue) start()
  else void prepareToPlay(item, () => around(start))
  return true
}
