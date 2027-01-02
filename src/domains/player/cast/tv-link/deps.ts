/**
 * What the TV screen reads from this page.
 *
 * @module domains/player/cast/tv-link/deps
 */
import { toast } from '@components/toaster'
import { clientText } from '@shared/i18n/translate/client'
import { dispatch } from '@player/commands/dispatch'
import { DEFAULT_TV_UI, type TvUi } from '@player/cast/protocol'
import { tvUiStore } from '@player/cast/tv-ui'
import { turnMangaTv } from '@player/cast/manga-tv'
import type { CastSettings } from '@player/cast/engine/settings'
import { languageKey } from '@player/engines/episode/languages/kinds'
import { musicSessionStore } from '@player/engines/audio/session'
import { episodeSessionStore } from '@player/engines/episode/session'
import { lyricsPrefsStore } from '@player/services/lyrics'
import { playerStore } from '@player/stores/use-player-store/store'
import { resetChain } from '@player/utils/episode-chain'
import { queuedNext } from '@player/utils/queued-next'
import { currentChapter, currentTrack, watchChapter } from './media-deps'
import { pageTvQueue } from './queue'
import type { TvChange, TvLinkDeps } from './types'
import { upNext } from './up-next'

/** The page's accent, painted to read it as sRGB whatever its CSS syntax. */
const accent = () => {
  const context = document.createElement('canvas').getContext('2d')
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-brand-500')
    .trim()
  if (!context || !value) return undefined
  context.fillStyle = value
  context.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

const SKIP_CHIPS = {
  button: 'Skip button',
  auto: 'Auto skip',
  never: 'No skip',
} as const

const ui = (): TvUi => {
  const { accent: chosen, ...shown } = tvUiStore.getState()
  return {
    ...shown,
    // The lyrics button of the player rules both screens.
    lyrics: lyricsPrefsStore.getState().isVisible,
    accent: chosen ?? accent() ?? DEFAULT_TV_UI.accent,
    sender: matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer',
  }
}

const watchUi = (listener: () => void) => {
  const stopTv = tvUiStore.subscribe(listener)
  const stopLyrics = lyricsPrefsStore.subscribe((state, previous) => {
    if (state.isVisible !== previous.isVisible) listener()
  })
  return () => {
    stopTv()
    stopLyrics()
  }
}

const SENT: Record<TvChange, (value: string) => string> = {
  settings: () => clientText('Sent to the TV'),
  subtitles: () => clientText('Subtitles changed on the TV'),
  speed: (value) => clientText('Speed {value} sent to the TV', { value }),
  quality: (value) => clientText('Quality {value} sent to the TV', { value }),
  audio: (value) => clientText('Audio {value} sent to the TV', { value }),
  skip: () => clientText('Skip preference sent to the TV'),
}

const chips = () => {
  const session = episodeSessionStore.getState()
  const audio = session.languages.find(
    (option) => languageKey(option) === session.selectedKey
  )?.label
  const subtitles = session.isSubtitleOff ? null : session.subtitleLanguage
  const { prefs } = playerStore.getState()
  return [
    audio && `Audio ${audio}`,
    subtitles
      ? `Subs ${subtitles.toUpperCase()} ${prefs.subtitles.size}%`
      : 'Subs off',
    session.quality === 'auto' ? 'Auto quality' : `${session.quality}p`,
    SKIP_CHIPS[prefs.video.skipSegments],
  ].filter((chip): chip is string => Boolean(chip))
}

export const pageTvDeps = (settings: CastSettings): TvLinkDeps => ({
  context: () => ({ chips: chips(), next: upNext() }),
  style: () => settings.getStyle(),
  ui,
  watchUi,
  playNext: () => {
    // The viewer pressed OK: they are there.
    resetChain()
    dispatch({ type: 'next', reason: 'user' })
  },
  playPrevious: () => dispatch({ type: 'previous', positionSeconds: 0 }),
  queue: () => pageTvQueue(chips()),
  jumpTo: (uid) => dispatch({ type: 'jumpTo', uid }),
  playingUid: () => playerStore.getState().playback.uid ?? undefined,
  switchingTo: () => musicSessionStore.getState().pendingMode,
  track: currentTrack,
  reading: currentChapter,
  watchReading: watchChapter,
  turnPage: (to) => {
    // What is queued goes before the next chapter of the manga.
    const isQueued =
      to === 'chapter' && !!queuedNext(playerStore.getState().queue)
    if (isQueued) dispatch({ type: 'next', reason: 'user' })
    else turnMangaTv(to)
  },
  confirm: (change, value = '') =>
    toast({
      id: `cast-sent-${change}`,
      kind: 'success',
      title: SENT[change](value),
    }),
  watchSkip: (listener) =>
    playerStore.subscribe((state, previous) => {
      const { skipSegments } = state.prefs.video
      if (skipSegments !== previous.prefs.video.skipSegments)
        listener(SKIP_CHIPS[skipSegments])
    }),
})
