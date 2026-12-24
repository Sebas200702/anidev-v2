/**
 * Keyboard shortcuts of the episode player (E12), bound once by the shell.
 *
 * @module domains/player/components/MediaShell/use-episode-shortcuts
 * @remarks
 * Active only while an episode is current, and only for keys pressed inside
 * the player or the shell (`data-player-region`), never in inputs.
 */
import {
  episodeControls,
  episodeSessionStore,
} from '@player/engines/episode/session'
import {
  pickDefaultSubtitle,
  resolveShortcut,
  runShortcut,
  type ShortcutContext,
} from '@player/engines/episode/shortcuts'
import { buildSections } from '@player/utils/episode-bar'
import { dispatch } from '@player/commands'
import { isInRoom } from '@player/services/room-state'
import { playbackControls } from '@player/services/coordinator'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { readDockLinks } from '@player/utils/dock-links'
import { getPositionAt } from '@player/utils/playback-position'
import { useEffect } from 'react'
import {
  playNextEpisode,
  playPreviousEpisode,
} from '@player/components/EpisodeDockBar/next-episode'
import { toggleFullscreen } from './browser'

const buildContext = (): ShortcutContext => {
  const { playback, prefs } = playerStore.getState()
  const position = getPositionAt(playback, Date.now())
  const duration = playback.durationSeconds ?? 0
  const session = episodeSessionStore.getState()
  const links = readDockLinks(
    document.querySelector<HTMLElement>('[data-player-dock]')?.dataset
  )
  return {
    position,
    duration,
    volume: prefs.volume,
    rate: playback.rate,
    segmentEnd: buildSections(session.chapters, duration, position).segment
      ?.end,
    subtitleLanguage: session.subtitleLanguage,
    defaultSubtitle: pickDefaultSubtitle(
      session.subtitles,
      session.selectedKey
    ),
    toggle: playbackControls.toggle,
    seek: playbackControls.seek,
    setVolume: playbackControls.setVolume,
    setRate: episodeControls.setRate,
    toggleMute: () =>
      playerStore.setState((state) => ({
        prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
      })),
    toggleFullscreen,
    togglePip: episodeControls.togglePip,
    selectSubtitle: episodeControls.selectSubtitle,
    goNext: () =>
      isInRoom()
        ? dispatch({ type: 'next', reason: 'user' })
        : playNextEpisode(links),
    goPrevious: () =>
      isInRoom()
        ? dispatch({ type: 'previous', positionSeconds: position })
        : playPreviousEpisode(links),
  }
}

/** Binds the document-level key handler. */
export const useEpisodeShortcuts = (): void => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (selectCurrentItem(playerStore.getState())?.kind !== 'episode') return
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
