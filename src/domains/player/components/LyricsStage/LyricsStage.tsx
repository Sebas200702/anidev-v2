/**
 * LyricsStage — store-connected karaoke view of the playing track.
 *
 * @module domains/player/components/LyricsStage/LyricsStage
 * @remarks
 * Rendered by the shell into the media layer's overlay slot while a music
 * track plays in audio mode, docked or fullscreen. Video mode shows the video
 * itself, so the stage steps aside.
 */
import { playbackControls } from '@player/services/coordinator'
import {
  lyricsPrefsStore,
  resetLyricsStyle,
  useLyricsPrefs,
} from '@player/services/lyrics'
import {
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { planLyricSync, resolveLines } from '@player/utils/lyric-timing'
import { useEffect, useMemo, useRef } from 'react'
import { LyricsStageView } from './LyricsStageView'
import { useActiveLine } from './use-active-line'
import { useKaraokeFill } from './use-karaoke-fill'
import { useCurrentLyrics } from './use-current-lyrics'

/** Props of {@link LyricsStage}. */
export interface LyricsStageProps {
  isFullscreen?: boolean
  /** Closes fullscreen; with it the stage renders the karaoke header. */
  onExitFullscreen?: () => void
}

/** Lyric view of the current music item. */
export function LyricsStage({
  isFullscreen,
  onExitFullscreen,
}: Readonly<LyricsStageProps>) {
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const lyrics = useCurrentLyrics()
  const { item, musicId, mode } = lyrics
  const { layers, isVisible, offsetMs, isFitted, sync, style } = useLyricsPrefs(
    (state) => state
  )
  const duration = usePlaybackDuration()
  const crossfade = usePlayerStore((state) => state.prefs.crossfadeSeconds)
  const rawLines = lyrics.data?.lines ?? []
  const isSynced = lyrics.data?.isSynced ?? false
  const { lines, quality, isFitActive } = useMemo(
    () =>
      resolveLines({
        lines: rawLines,
        durationSec: duration,
        isSynced,
        isAligned: lyrics.data?.isAligned ?? false,
        isFitted,
      }),
    [rawLines, duration, isSynced, lyrics.data?.isAligned, isFitted]
  )
  const syncPlan = useMemo(() => planLyricSync(lines, sync), [lines, sync])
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
  useEffect(() => lyricsPrefsStore.getState().setSong(musicId), [musicId])
  const languages = lyrics.data?.languages ?? []

  if (!item || mode !== 'audio' || !isVisible) return null
  // While the audio loads the cover and title already show; a playback
  // failure steps aside so the frame's "Couldn't play" notice is seen.
  if (status === 'error') return null
  const prefs = lyricsPrefsStore.getState()
  return (
    <div ref={rootRef} className="contents">
      <LyricsStageView
        status={lyrics.status}
        lines={lines}
        isSynced={isSynced}
        isPending={lyrics.data?.isPending ?? false}
        romajiStatus={lyrics.data?.romajiStatus}
        languages={languages}
        syncQuality={quality}
        isFitted={isFitActive}
        onToggleFit={prefs.toggleFit}
        syncPlan={syncPlan}
        sync={sync}
        onSyncChange={prefs.setSync}
        lyricsStyle={style}
        onStyleChange={prefs.setStyle}
        onStyleReset={resetLyricsStyle}
        activeIndex={activeIndex}
        layers={layers}
        offsetMs={offsetMs}
        isFullscreen={isFullscreen}
        trackTitle={item.title}
        cover={{
          title: item.title,
          artist: item.subtitle,
          series: item.kind === 'music' ? item.payload?.animeTitle : undefined,
          artworkUrl: item.artworkUrl,
          // Both songs show while they cross (the crossfade), else a short dissolve.
          dissolveMs: crossfade > 0 ? crossfade * 1000 : 300,
        }}
        karaoke={
          isFullscreen && onExitFullscreen
            ? {
                title: item.title,
                artist: item.subtitle,
                series:
                  item.kind === 'music' ? item.payload.animeTitle : undefined,
                themeLabel:
                  item.kind === 'music' ? item.payload.themeLabel : undefined,
                animeId:
                  item.kind === 'music' ? item.payload.animeId : undefined,
                artworkUrl: item.artworkUrl,
                onClose: onExitFullscreen,
              }
            : undefined
        }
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
