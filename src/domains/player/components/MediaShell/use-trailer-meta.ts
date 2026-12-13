/**
 * Looks up the title of a pasted YouTube link once the user pressed play.
 *
 * @module domains/player/components/MediaShell/use-trailer-meta
 * @remarks
 * A pasted link is queued as "Vídeo de YouTube". Pressing play opens the
 * embed, which already talks to YouTube, so only then is the title asked for
 * (oEmbed). Catalog trailers carry their own title and never need it.
 */
import { trailerMetaStore } from '@player/services/trailer-meta'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { PASTED_TRAILER_TITLE } from '@player/utils/trailer-item/constants'
import { useEffect } from 'react'

const ASKED_STATUSES = new Set(['loading', 'playing', 'ended', 'error'])

/** Fills the title of the current pasted trailer after the first play. */
export const useTrailerMetaLookup = (): void => {
  const item = useCurrentItem()
  const hasPressedPlay = usePlayerStore((state) =>
    ASKED_STATUSES.has(state.playback.status)
  )
  const youtubeId =
    item?.kind === 'trailer' && item.title === PASTED_TRAILER_TITLE
      ? item.payload.youtubeId
      : undefined
  useEffect(() => {
    if (youtubeId && hasPressedPlay)
      void trailerMetaStore.getState().load(youtubeId)
  }, [youtubeId, hasPressedPlay])
}
