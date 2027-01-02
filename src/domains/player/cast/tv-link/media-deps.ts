/**
 * The song or chapter of the page, worded for the TV.
 *
 * @module domains/player/cast/tv-link/media-deps
 */
import { clientText } from '@shared/i18n/translate/client'
import { getMangaTv, subscribeMangaTv } from '@player/cast/manga-tv'
import type { TvChapter, TvTrack } from '@player/cast/protocol'
import { playerStore } from '@player/stores/use-player-store/store'
import { queuedNext } from '@player/utils/queued-next'
import { watchNextFacts } from './next-facts'
import { upNext } from './up-next'

const current = () => {
  const { queue, playback } = playerStore.getState()
  return playback.uid ? queue.items[playback.uid] : undefined
}

export const currentTrack = (isVideo: boolean): TvTrack | undefined => {
  const item = current()
  if (item?.kind !== 'music') return undefined
  const { musicId, versionId, themeLabel, animeTitle, animeId } = item.payload
  return {
    title: item.title,
    artist: item.subtitle,
    label: [themeLabel, animeTitle].filter(Boolean).join(' · ') || undefined,
    coverUrl: item.artworkUrl,
    backdropUrl: animeId ? `/media/anime/${animeId}/banner` : undefined,
    musicId,
    versionId,
    isVideo,
    next: upNext(),
  }
}

export const currentChapter = (): TvChapter | undefined => {
  const item = current()
  if (item?.kind !== 'manga') return undefined
  const facts = getMangaTv() ?? { isRtl: true, page: 0, total: 0 }
  const isBroken = playerStore.getState().playback.status === 'error'
  return {
    ...facts,
    nextTitle: queuedNext(playerStore.getState().queue),
    title: item.title,
    coverUrl: item.artworkUrl,
    problem: isBroken
      ? (facts.problem ?? clientText('No source has this chapter right now.'))
      : facts.problem,
  }
}

/** Calls `listener` when the chapter, its page or its state change. */
export const watchChapter = (listener: () => void) => {
  const stopReader = subscribeMangaTv(listener)
  const stopFacts = watchNextFacts(listener)
  const stopPlayer = playerStore.subscribe((state, previous) => {
    const { uid, status } = state.playback
    const isQueued =
      state.queue !== previous.queue ||
      state.prefs.queue !== previous.prefs.queue
    if (
      isQueued ||
      uid !== previous.playback.uid ||
      status !== previous.playback.status
    )
      listener()
  })
  return () => {
    stopReader()
    stopFacts()
    stopPlayer()
  }
}
