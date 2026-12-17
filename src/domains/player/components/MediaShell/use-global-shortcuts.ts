/**
 * Keyboard shortcuts for music and trailers, bound once by the shell.
 *
 * @module domains/player/components/MediaShell/use-global-shortcuts
 * @remarks
 * The shortcuts panel lists play/pause, seek, volume, mute and next/previous
 * for every kind, but only the episode player bound them. This covers the
 * kinds that share the same transport (music, trailer) with the same key
 * resolution: pressed inside `data-player-region`, never in inputs, never when
 * a control already handled the key. Window actions (fullscreen, PiP),
 * subtitles, speed and segment skipping are episode-only and stay no-ops here.
 */
import { dispatch } from '@player/commands'
import {
  resolveShortcut,
  runShortcut,
  type ShortcutContext,
} from '@player/engines/episode/shortcuts'
import { playbackControls } from '@player/services/coordinator'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { getPositionAt } from '@player/utils/playback-position'
import { useEffect } from 'react'

const noop = () => undefined

const buildContext = (): ShortcutContext => {
  const { playback, prefs } = playerStore.getState()
  const position = getPositionAt(playback, Date.now())
  return {
    position,
    duration: playback.durationSeconds ?? 0,
    volume: prefs.volume,
    rate: playback.rate,
    subtitleLanguage: null,
    toggle: playbackControls.toggle,
    seek: playbackControls.seek,
    setVolume: playbackControls.setVolume,
    setRate: noop,
    toggleMute: () =>
      playerStore.setState((state) => ({
        prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
      })),
    toggleFullscreen: noop,
    togglePip: noop,
    selectSubtitle: noop,
    goNext: () => dispatch({ type: 'next', reason: 'user' }),
    goPrevious: () => dispatch({ type: 'previous', positionSeconds: position }),
  }
}

/** Kinds this hook serves; episodes have their own, fuller binding. */
const KINDS = new Set(['music', 'trailer'])

/** Binds the document-level key handler. */
export const useGlobalShortcuts = (): void => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const kind = selectCurrentItem(playerStore.getState())?.kind
      if (!kind || !KINDS.has(kind)) return
      const action = resolveShortcut(
        event,
        playerStore.getState().prefs.controls
      )
      if (!action) return
      event.preventDefault()
      runShortcut(action, buildContext())
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}
