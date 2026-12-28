/**
 * TrailerStage — store-connected poster facade of the current trailer.
 *
 * @module domains/player/components/TrailerStage/TrailerStage
 * @remarks
 * Rendered inside the media layer for trailer items only. While the video
 * plays it renders only the transparent click layer, so the frame underneath
 * shows through and a click toggles playback.
 */
import { clientText } from '@shared/i18n/translate/client'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { PRIVACY_NOTE } from '@player/components/TrailerDockBar/constants'
import { dispatch } from '@player/commands'
import { useHasMounted } from '@player/components/MediaShell/use-has-mounted'
import { playbackControls } from '@player/services/coordinator'
import {
  selectUpcomingUids,
  useCurrentItem,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import {
  buildYouTubeWatchUrl,
  getTrailerPoster,
  isTrailerConnected,
} from '@player/utils/trailer-item'
import { getYouTubePosterUrls } from '@player/utils/youtube-poster'
import { TrailerClickLayerView } from './TrailerClickLayerView'
import { TrailerStageView, type TrailerStageState } from './TrailerStageView'

const getState = (status: string): TrailerStageState | undefined => {
  if (status === 'playing') return undefined
  if (status === 'loading') return 'loading'
  if (status === 'ended') return 'ended'
  return status === 'error' ? 'error' : 'play'
}

/** Facade over the hidden frame; a click layer while playing, `null` for other kinds. */
export function TrailerStage() {
  const hasMounted = useHasMounted()
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const hasNext = usePlayerStore((s) => selectUpcomingUids(s).length > 0)
  const state = getState(status)
  // The saved queue is read on the client only: wait for hydration.
  if (!hasMounted || item?.kind !== 'trailer') return null
  if (!state) {
    return (
      <TrailerClickLayerView
        onToggle={playbackControls.toggle}
        onFullscreen={toggleFullscreen}
      />
    )
  }

  const { youtubeId } = item.payload
  const isConnected = isTrailerConnected(status, position)
  return (
    <TrailerStageView
      state={state}
      posterUrl={getTrailerPoster(item, isConnected)}
      fallbackPosterUrl={
        item.artworkUrl ? undefined : getYouTubePosterUrls(youtubeId).fallback
      }
      youtubeUrl={buildYouTubeWatchUrl(youtubeId, position)}
      hint={isConnected ? undefined : clientText(PRIVACY_NOTE)}
      hasNext={hasNext}
      onPlay={playbackControls.play}
      onRestart={() => {
        playbackControls.seek(0)
        playbackControls.play()
      }}
      onNext={() => dispatch({ type: 'next', reason: 'user' })}
    />
  )
}
