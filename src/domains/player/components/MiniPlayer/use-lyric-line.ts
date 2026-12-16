/**
 * The lyric line being sung, for the mini-player and the mobile bar.
 *
 * @module domains/player/components/MiniPlayer/use-lyric-line
 * @remarks
 * Only synced lyrics of a track in audio mode give a line; the request is
 * made only while a bar shows it (the docked lyric view has its own).
 */
import { useCurrentLyrics } from '@player/components/LyricsStage/use-current-lyrics'
import { useActiveLine } from '@player/components/LyricsStage/use-active-line'
import { useLyricsPrefs } from '@player/services/lyrics'
import { useSyncExternalStore } from 'react'
import {
  usePlaybackPosition,
  usePlaybackStatus,
} from '@player/stores/use-player-store'

const DESKTOP_QUERY = '(min-width: 48rem)'

const subscribe = (notify: () => void) => {
  const query = window.matchMedia(DESKTOP_QUERY)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

/** `md` and up, where the floating card replaces the bottom bar. */
const useIsDesktop = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  )

/**
 * @param isEnabled - The surface is on screen
 * @param surface - `card` (md and up) or `bar` (below md): both are mounted,
 *   only the one the viewport shows asks for the lyrics
 * @returns The text of the active line, `undefined` when there is none
 */
export const useLyricLine = (
  isEnabled: boolean,
  surface: 'card' | 'bar'
): string | undefined => {
  const isDesktop = useIsDesktop()
  const isShown = isEnabled && (surface === 'card') === isDesktop
  const lyrics = useCurrentLyrics(isShown)
  const offsetMs = useLyricsPrefs((state) => state.offsetMs)
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const lines = lyrics.data?.lines ?? []
  const isSynced = lyrics.data?.isSynced ?? false
  const index = useActiveLine(
    lines,
    isSynced,
    offsetMs,
    status === 'playing',
    position
  )
  if (!isShown || lyrics.mode !== 'audio') return undefined
  return index >= 0 ? lines[index]?.text : undefined
}
