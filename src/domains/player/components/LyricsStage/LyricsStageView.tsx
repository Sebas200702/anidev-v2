/**
 * LyricsStageView — the lyric-first face of the audio dock, presentational.
 *
 * @module domains/player/components/LyricsStage/LyricsStageView
 * @remarks
 * Fills the media frame over the blurred artwork (shared-patterns, music
 * FIG. 01, 02 and 06). Synced lyrics highlight the active line and follow
 * it; unsynced lyrics are plain text with free scroll; a cut still being
 * aligned shows its raw lines. Nothing else sits over the lyrics: languages,
 * word sync and offset live in the settings aside. The no-lyrics state
 * names the song; empty and failed states retry.
 */
import {
  DEFAULT_LYRICS_STYLE,
  getLyricsStyleVars,
} from '@player/services/lyrics'
import type { LyricsStyle } from '@player/services/lyrics'
import type {
  LayerLanguage,
  LyricLine,
  LineSyncPlan,
  SyncQuality,
} from '@player/utils/lyric-timing'
import { type CSSProperties, useRef } from 'react'
import { KaraokeBackdrop } from './KaraokeBackdrop'
import { getBackdropLook } from './karaoke-backdrop'
import { KaraokeHeader } from './KaraokeHeader'
import type { KaraokeHeaderProps } from './KaraokeHeader'
import { LyricsList } from './LyricsList'
import { NoLyrics, Notice } from './Notice'
import { DockedCover } from './DockedCover'
import type { DockedCoverProps } from './DockedCover'
import { useAutoscroll } from './use-autoscroll'

/** Props of {@link LyricsStageView}. */
export interface LyricsStageViewProps {
  status: 'loading' | 'ready' | 'empty' | 'error'
  /** Song title, named by the no-lyrics state. */
  trackTitle?: string
  /** Docked: the cover column left of the lyrics (MusicAudio). */
  cover?: DockedCoverProps
  lines: LyricLine[]
  isSynced: boolean
  /** Raw lines while a cut aligns: shown as they are, never as a loader. */
  isPending?: boolean
  activeIndex: number
  layers: string[]
  offsetMs: number
  romajiStatus?: 'ready' | 'partial' | 'latin' | 'unavailable'
  /** Translations present or available on request. */
  languages?: LayerLanguage[]
  syncQuality?: SyncQuality
  isFitted?: boolean
  onToggleFit?: () => void
  /** Per-line word-sync decision; absent: lines render as before. */
  syncPlan?: LineSyncPlan[]
  sync?: 'auto' | 'line'
  onSyncChange?: (sync: 'auto' | 'line') => void
  isFullscreen?: boolean
  /** Fullscreen karaoke: shows the header and the flat background. */
  karaoke?: Omit<KaraokeHeaderProps, 'children' | 'onClose'> & {
    /** MAL id of the anime; its background feeds the backdrop. */
    animeId?: number
    onClose: () => void
  }
  /** Blurred cover behind the karaoke lyrics; default on. */
  hasBackdrop?: boolean
  /** Font, size, weight and colours; absent: the built-in look. */
  lyricsStyle?: LyricsStyle
  /** Shows the style button; omitted hides it. */
  onStyleChange?: (change: Partial<LyricsStyle>) => void
  onStyleReset?: () => void
  onSeekLine: (index: number) => void
  onToggleLayer: (layer: string) => void
  onNudge: (deltaMs: number) => void
  onResetOffset: () => void
  onRetry: () => void
}

/** Lyric view over the media frame. */
export function LyricsStageView(props: Readonly<LyricsStageViewProps>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  useAutoscroll(scrollRef, props.activeIndex)
  const isReady = props.status === 'ready'
  const { karaoke } = props
  const look = getBackdropLook(
    (props.lyricsStyle ?? DEFAULT_LYRICS_STYLE).background
  )
  const hasBackdrop =
    karaoke !== undefined && look !== undefined && props.hasBackdrop !== false
  return (
    <div
      data-lyrics-stage
      data-karaoke-stage={karaoke ? '' : undefined}
      data-backdrop={hasBackdrop || undefined}
      style={
        getLyricsStyleVars(
          props.lyricsStyle ?? DEFAULT_LYRICS_STYLE
        ) as CSSProperties
      }
      className={
        karaoke
          ? 'bg-surface pointer-events-auto absolute inset-0 isolate flex flex-col bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_oklab,var(--color-brand-900)_65%,transparent),transparent_60%)]'
          : 'bg-surface/70 pointer-events-auto absolute inset-0 flex gap-[6%] pl-[5.4%] backdrop-blur-[18px] backdrop-saturate-[.8] max-sm:pl-0'
      }
    >
      {karaoke && look && hasBackdrop ? (
        <KaraokeBackdrop
          look={look}
          animeId={karaoke.animeId}
          artworkUrl={karaoke.artworkUrl}
        />
      ) : null}
      {karaoke ? <KaraokeHeader {...karaoke} /> : null}
      {!karaoke && props.cover ? <DockedCover {...props.cover} /> : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {props.status === 'loading' ? (
          <Notice>Looking up lyrics…</Notice>
        ) : null}
        {props.status === 'empty' ? (
          <NoLyrics title={props.trackTitle} onRetry={props.onRetry} />
        ) : null}
        {props.status === 'error' ? (
          <Notice onRetry={props.onRetry}>Couldn't load the lyrics</Notice>
        ) : null}
        {isReady ? (
          <LyricsList
            scrollRef={scrollRef}
            lines={props.lines}
            plan={props.syncPlan}
            activeIndex={props.activeIndex}
            isSynced={props.isSynced}
            layers={props.layers}
            isFullscreen={props.isFullscreen}
            isKaraoke={karaoke !== undefined}
            onSeekLine={props.onSeekLine}
          />
        ) : null}
      </div>
    </div>
  )
}
