/**
 * LyricsStage — store-connected karaoke view of the playing track.
 *
 * @module domains/player/components/LyricsStage/LyricsStage
 * @remarks
 * Rendered by the shell into the media layer's overlay slot while a music
 * track plays in audio mode, docked or fullscreen. Video mode shows the video
 * itself, so the stage steps aside.
 */
import { useMusicSession } from '@player/engines/audio/session'
import { playbackControls } from '@player/services/coordinator'
import { lyricsPrefsStore, useLyricsPrefs } from '@player/services/lyrics'
import {
  useCurrentItem,
  usePlaybackPosition,
  usePlaybackStatus,
} from '@player/stores/use-player-store'
import { useEffect, useRef } from 'react'
import { LyricsStageView } from './LyricsStageView'
import { useActiveLine } from './use-active-line'
import { useKaraokeFill } from './use-karaoke-fill'
import { useLyrics } from './use-lyrics'

/** Props of {@link LyricsStage}. */
export interface LyricsStageProps {
  isFullscreen?: boolean
}

/** Lyric view of the current music item. */
export function LyricsStage({ isFullscreen }: LyricsStageProps) {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const session = useMusicSession((state) => state)
  const { layers, isVisible, offsetMs } = useLyricsPrefs((state) => state)
  const musicId = item?.kind === 'music' ? item.payload.musicId : undefined
  const version = session.version ?? session.versions[0]
  const lyrics = useLyrics(
    musicId,
    version === undefined ? undefined : session.versionIds[version]
  )
  const lines = lyrics.data?.lines ?? []
  const isSynced = lyrics.data?.isSynced ?? false
  const isPlaying = status === 'playing'
  const activeIndex = useActiveLine(
    lines,
    isSynced,
    offsetMs,
    isPlaying,
    position
  )
  const rootRef = useRef<HTMLDivElement>(null)
  useKaraokeFill(rootRef, activeIndex, offsetMs, isPlaying)
  // biome-ignore lint/correctness/useExhaustiveDependencies: the offset starts again with every track
  useEffect(() => lyricsPrefsStore.getState().resetOffset(), [musicId])

  if (!item || session.mode !== 'audio' || !isVisible) return null
  if (status === 'loading' || status === 'error') return null
  const prefs = lyricsPrefsStore.getState()
  return (
    <div ref={rootRef} className="contents">
      <LyricsStageView
        status={lyrics.status}
        lines={lines}
        isSynced={isSynced}
        isPending={lyrics.data?.isPending ?? false}
        activeIndex={activeIndex}
        layers={layers}
        offsetMs={offsetMs}
        isFullscreen={isFullscreen}
        onSeekLine={(index) =>
          playbackControls.seek(((lines[index].timeMs ?? 0) - offsetMs) / 1000)
        }
        onToggleLayer={prefs.toggleLayer}
        onNudge={prefs.nudgeOffset}
        onResetOffset={prefs.resetOffset}
        onRetry={lyrics.retry}
      />
    </div>
  )
}
