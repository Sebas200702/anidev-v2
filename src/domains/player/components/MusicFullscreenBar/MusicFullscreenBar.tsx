/**
 * MusicFullscreenBar — store-connected control bar for fullscreen music.
 *
 * @module domains/player/components/MusicFullscreenBar/MusicFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element, over the video or the lyric view. It hides after 3 s
 * without pointer movement while playing and stays visible when paused. A
 * music video on a touch screen gets {@link TouchControls}; the lyric view
 * keeps this bar, because its lines take the taps.
 */
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { CastButton } from '@player/components/CastButton'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { useIsPictureAway } from '@player/components/PictureAway'
import { QueueColumn } from '@player/components/QueueColumn'
import { TouchControls, useIsTouch } from '@player/components/TouchControls'
import {
  useIsMusicBusy,
  useMusicMode,
} from '@player/components/music-mode-toggle'
import { useMusicSession } from '@player/engines/audio/session'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { dispatch } from '@player/commands'
import { playbackControls } from '@player/services/coordinator'
import { useSettingsAside } from '@player/services/settings-aside'
import {
  selectUpcomingUids,
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { lyricsPrefsStore, useLyricsPrefs } from '@player/services/lyrics'
import { formatClock, formatDuration } from '@player/utils/format-time'
import { getPositionAt } from '@player/utils/playback-position'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { TouchMusicActions } from './TouchMusicActions'
import { MusicFullscreenBarView } from './MusicFullscreenBarView'
import { useControlsIdle } from './use-idle'

/** Props of {@link MusicFullscreenBar}. */
export interface MusicFullscreenBarProps {
  target: HTMLElement
}

const setVolume = (volume: number) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, volume, isMuted: false },
  }))

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

const goPrevious = () =>
  dispatch({
    type: 'previous',
    positionSeconds: getPositionAt(playerStore.getState().playback, Date.now()),
  })

const goNext = () => dispatch({ type: 'next', reason: 'user' })

/** Compact bar over the fullscreen music picture. */
export function MusicFullscreenBar({ target }: MusicFullscreenBarProps) {
  const item = useCurrentItem()
  const canNext = usePlayerStore(selectCanNext)
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const isLyricsVisible = useLyricsPrefs((state) => state.isVisible)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  const isIdle = useControlsIdle()
  const isTouch = useIsTouch()
  const isVideo = useMusicSession((state) => state.mode === 'video')
  const mode = useMusicMode()
  const isBusy = useIsMusicBusy()
  const isPictureAway = useIsPictureAway()
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  if (item?.kind !== 'music') return null
  const isTouchVideo = isTouch && isVideo
  const toggleQueue = () => setIsQueueOpen((isOpen) => !isOpen)
  const shared = {
    status,
    position,
    duration,
    isMuted,
    isBusy,
    canNext,
    isQueueOpen,
    onQueue: toggleQueue,
    queuePanel: isQueueOpen ? (
      <FullscreenQueuePanel onClose={toggleQueue}>
        <QueueColumn />
      </FullscreenQueuePanel>
    ) : null,
    onToggle: playbackControls.toggle,
    onSeek: playbackControls.seek,
    onPrevious: goPrevious,
    onNext: goNext,
    onToggleMute: toggleMute,
    onExit: toggleFullscreen,
  }
  if (isTouchVideo)
    return createPortal(
      <TouchControls
        {...shared}
        title={[item.subtitle, item.title].filter(Boolean).join(' — ')}
        actions={<TouchMusicActions />}
        isHeld={isSettingsOpen || isPictureAway}
        hasOwnCenter={
          isPictureAway || status === 'loading' || status === 'error'
        }
      />,
      target
    )
  return createPortal(
    <MusicFullscreenBarView
      {...shared}
      positionLabel={formatClock(position)}
      durationLabel={formatDuration(duration)}
      volume={volume}
      isLyricsVisible={isLyricsVisible}
      isVideo={mode.isVideo}
      hasVideo={mode.hasVideo}
      isSwitching={mode.isSwitching}
      onToggleMode={isTouch ? undefined : mode.onToggle}
      touchActions={isTouch ? <TouchMusicActions /> : undefined}
      isHidden={
        isIdle && status === 'playing' && !isQueueOpen && !isSettingsOpen
      }
      queueCount={upcoming + 1}
      cast={isTouch ? undefined : <CastButton />}
      onVolume={setVolume}
      onToggleLyrics={() => lyricsPrefsStore.getState().toggleVisible()}
    />,
    target
  )
}
