/**
 * Music state the bar shows: the frame notice (a failure or the sleep
 * warning), the right side of the meta line and the lyrics toggle.
 *
 * @module domains/player/components/AudioDockBar/use-music-bar
 */
import { useMusicSession } from '@player/engines/audio/session'
import { lyricsPrefsStore, useLyricsPrefs } from '@player/services/lyrics'
import { useMusicExtras } from '@player/services/music-extras'
import {
  selectUpcomingUids,
  useCurrentItem,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { buildMusicSummary } from '@player/utils/music-summary'
import { SLEEP_WARNING_MS } from '@player/utils/sleep-timer'

/** Frame notice for a music session notice code. */
export const getMusicNotice = (notice?: string): string | undefined => {
  if (notice === 'no-video') return 'No video for this song'
  if (notice === 'video-failed') return 'Could not load video'
  return notice ? "Couldn't switch" : undefined
}

const toggleLyrics = () => lyricsPrefsStore.getState().toggleVisible()

const useNextTitle = () =>
  usePlayerStore((state) => {
    const uid = selectUpcomingUids(state)[0]
    const next = uid === undefined ? undefined : state.queue.items[uid]
    if (!next) return undefined
    return next.subtitle ? `${next.title} — ${next.subtitle}` : next.title
  })

const useSleepWarning = () => {
  const sleep = useMusicExtras((state) => state.sleep)
  const remainingMs = useMusicExtras((state) => state.sleepStatus?.remainingMs)
  if (sleep?.kind !== 'time' || remainingMs === undefined) return undefined
  if (remainingMs > SLEEP_WARNING_MS) return undefined
  return `Pausing in ${Math.ceil(remainingMs / 1000)} s`
}

export const useMusicBar = () => {
  const session = useMusicSession((state) => state)
  const item = useCurrentItem()
  const next = useNextTitle()
  const sleepWarning = useSleepWarning()
  const isLyricsVisible = useLyricsPrefs((state) => state.isVisible)
  const isVideo = session.mode === 'video'
  const payload = item?.kind === 'music' ? item.payload : undefined
  return {
    isVideo,
    notice: getMusicNotice(session.notice) ?? sleepWarning,
    summary: buildMusicSummary({
      mode: session.mode,
      themeLabel: payload?.themeLabel,
      animeTitle: payload?.animeTitle,
      resolution: session.resolution ?? session.defaultResolution,
      versions: session.versions,
      version: session.version ?? session.defaultVersion,
      next,
    }),
    isLyricsVisible,
    onToggleLyrics: isVideo ? undefined : toggleLyrics,
  }
}
