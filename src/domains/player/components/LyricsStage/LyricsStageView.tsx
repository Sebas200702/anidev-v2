/**
 * LyricsStageView — the lyric-first face of the audio dock, presentational.
 *
 * @module domains/player/components/LyricsStage/LyricsStageView
 * @remarks
 * Fills the media frame over the blurred artwork (shared-patterns, music
 * FIG. 01, 02 and 06). Synced lyrics highlight the active line and follow
 * it; unsynced lyrics are plain text with free scroll; a cut still being
 * aligned shows its raw lines (no loader); empty and failed states retry.
 */
import { getLayerOptions } from '@player/utils/lyric-timing'
import type {
  LayerLanguage,
  LyricLayer,
  LyricLine,
  LineSyncPlan,
  SyncQuality,
} from '@player/utils/lyric-timing'
import { useRef } from 'react'
import { LyricsLine } from './LyricsLine'
import type { LyricLineState } from './LyricsLine'
import { Notice } from './Notice'
import { LyricsToolbar } from './LyricsToolbar'
import { useAutoscroll } from './use-autoscroll'

/** Props of {@link LyricsStageView}. */
export interface LyricsStageViewProps {
  status: 'loading' | 'ready' | 'empty' | 'error'
  lines: LyricLine[]
  isSynced: boolean
  /** Raw lines while a cut aligns: shown as they are, never as a loader. */
  isPending?: boolean
  activeIndex: number
  layers: LyricLayer[]
  offsetMs: number
  romajiStatus?: 'ready' | 'partial' | 'latin' | 'unavailable'
  /** Translations present or available on request. */
  languages?: LayerLanguage[]
  /** Languages being translated now: a skeleton shows under each line. */
  loadingLayers?: string[]
  syncQuality?: SyncQuality
  isFitted?: boolean
  onToggleFit?: () => void
  /** Per-line word-sync decision; absent: lines render as before. */
  syncPlan?: LineSyncPlan[]
  sync?: 'auto' | 'line'
  onSyncChange?: (sync: 'auto' | 'line') => void
  isFullscreen?: boolean
  onSeekLine: (index: number) => void
  onToggleLayer: (layer: LyricLayer) => void
  onNudge: (deltaMs: number) => void
  onResetOffset: () => void
  onRetry: () => void
}

const getState = (
  index: number,
  active: number,
  isSynced: boolean
): LyricLineState => {
  if (!isSynced) return 'plain'
  if (index === active) return 'active'
  return index < active ? 'past' : 'next'
}

const getSyncState = (isReady: boolean, isSynced: boolean) => {
  if (!isReady) return undefined
  return isSynced ? 'synced' : 'plain'
}

/** Lyric view over the media frame. */
export function LyricsStageView(props: LyricsStageViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  useAutoscroll(scrollRef, props.activeIndex)
  const isReady = props.status === 'ready'
  return (
    <div
      data-lyrics-stage
      className="bg-surface/85 pointer-events-auto absolute inset-0 flex flex-col bg-[radial-gradient(ellipse_at_15%_0%,color-mix(in_oklab,var(--color-brand-900)_45%,transparent),transparent_65%)] backdrop-blur-xl"
    >
      <LyricsToolbar
        layers={props.layers}
        options={getLayerOptions(props.lines, {
          romajiStatus: props.romajiStatus,
          languages: props.languages,
          loading: props.loadingLayers,
        })}
        hasMachineTranslation={props.languages?.some(
          (language) =>
            language.source === 'machine' &&
            language.state === 'ready' &&
            props.layers.includes(language.code)
        )}
        syncQuality={isReady ? props.syncQuality : undefined}
        isFitted={props.isFitted}
        onToggleFit={props.onToggleFit}
        sync={props.sync}
        onSyncChange={props.onSyncChange}
        offsetMs={props.offsetMs}
        isSynced={isReady && props.isSynced}
        syncState={getSyncState(isReady, props.isSynced)}
        onToggleLayer={props.onToggleLayer}
        onNudge={props.onNudge}
        onResetOffset={props.onResetOffset}
      />
      {props.status === 'loading' ? <Notice>Looking up lyrics…</Notice> : null}
      {props.status === 'empty' ? (
        <Notice onRetry={props.onRetry}>
          This track doesn't have lyrics yet
        </Notice>
      ) : null}
      {props.status === 'error' ? (
        <Notice onRetry={props.onRetry}>Couldn't load the lyrics</Notice>
      ) : null}
      {isReady ? (
        <>
          <div
            ref={scrollRef}
            className="relative flex-1 [mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_86%,transparent)] overflow-y-auto px-8 py-3 [scrollbar-width:none] max-sm:px-4"
          >
            <ol className="flex flex-col gap-[18px] py-[20%]">
              {props.lines.map((line, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: lines have no id and never reorder
                <li key={`${index}-${line.timeMs ?? 0}`}>
                  <LyricsLine
                    lines={props.lines}
                    index={index}
                    plan={props.syncPlan?.[index]}
                    state={getState(index, props.activeIndex, props.isSynced)}
                    layers={props.layers}
                    loadingLayers={props.loadingLayers}
                    isFullscreen={props.isFullscreen}
                    onSeek={props.isSynced ? props.onSeekLine : undefined}
                  />
                </li>
              ))}
            </ol>
          </div>
        </>
      ) : null}
    </div>
  )
}
