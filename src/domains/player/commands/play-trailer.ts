/**
 * "Play this trailer" action shared by the vanilla launchers and the link panel.
 *
 * @module domains/player/commands/play-trailer
 * @remarks
 * A launcher knows either the catalog's YouTube id or a pasted link. Pressing
 * the launcher of the trailer that is already current toggles play/pause;
 * any other trailer replaces the current item (`playNow`) or joins the queue.
 */
import { playbackControls } from '@player/services/coordinator/controls'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { PASTED_TRAILER_TITLE } from '@player/utils/trailer-item/constants'
import { createTrailerItem } from '@player/utils/trailer-item'
import { parseYouTubeRef } from '@player/utils/youtube-ref'
import { dispatch } from './dispatch'
import { prepareToPlay } from './prepare-to-play'

/** Trailer to play: a catalog id or any YouTube link. */
export type PlayTrailerInput = {
  title?: string
  subtitle?: string
  artworkUrl?: string
  startSeconds?: number
} & ({ youtubeId: string; link?: never } | { link: string; youtubeId?: never })

/** Options of {@link playTrailer}. */
export interface PlayTrailerOptions {
  /** Add to the end of the queue instead of playing now. */
  isEnqueue?: boolean
}

/**
 * Plays, toggles or enqueues a trailer.
 *
 * @returns `false` when the link is not a YouTube video
 */
export const playTrailer = (
  input: PlayTrailerInput,
  { isEnqueue = false }: PlayTrailerOptions = {}
): boolean => {
  const ref = input.link ? parseYouTubeRef(input.link) : undefined
  const youtubeId = input.youtubeId ?? ref?.id
  if (!youtubeId) return false
  const current = selectCurrentItem(playerStore.getState())
  if (
    !isEnqueue &&
    current?.kind === 'trailer' &&
    current.payload.youtubeId === youtubeId
  ) {
    playbackControls.toggle()
    return true
  }
  const item = createTrailerItem({
    youtubeId,
    title: input.title ?? PASTED_TRAILER_TITLE,
    subtitle: input.subtitle,
    artworkUrl: input.artworkUrl,
    startSeconds: input.startSeconds ?? ref?.startSeconds,
  })
  const start = () =>
    dispatch({ type: isEnqueue ? 'enqueue' : 'playNow', item })
  if (isEnqueue) start()
  else void prepareToPlay(item, start)
  return true
}
