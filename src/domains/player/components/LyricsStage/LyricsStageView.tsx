/**
 * LyricsStageView — the lyric-first face of the audio dock, presentational.
 *
 * @module domains/player/components/LyricsStage/LyricsStageView
 * @remarks
 * Fills the media frame over the blurred artwork (shared-patterns, music
 * FIG. 01, 02 and 06). Synced lyrics highlight the active line and follow
 * it; unsynced lyrics are plain text with free scroll; a cut still being
 * aligned shows its raw lines with a quiet note; no lyrics and failures have
 * their own states with a retry. Copy never names how lyrics are fetched.
 */
import { getAvailableLayers } from '@player/utils/lyric-timing'
import type { LyricLayer, LyricLine } from '@player/utils/lyric-timing'
import { useRef } from 'react'
import { LyricsBanner } from './LyricsBanner'
import { LyricsLine } from './LyricsLine'
import type { LyricLineState } from './LyricsLine'
import { LyricsToolbar } from './LyricsToolbar'
import { useAutoscroll } from './use-autoscroll'

/** Props of {@link LyricsStageView}. */
export interface LyricsStageViewProps {
  status: 'loading' | 'ready' | 'empty' | 'error'
  lines: LyricLine[]
  isSynced: boolean
  isPending: boolean
  activeIndex: number
  layers: LyricLayer[]
  offsetMs: number
  isFullscreen?: boolean
  onSeekLine: (index: number) => void
  onToggleLayer: (layer: LyricLayer) => void
  onNudge: (deltaMs: number) => void
  onResetOffset: () => void
  onRetry: () => void
}

const MESSAGE =
  'font-label text-xs tracking-[0.16em] text-neutral-300 uppercase'

const getState = (
  index: number,
  active: number,
  isSynced: boolean
): LyricLineState => {
  if (!isSynced) return 'plain'
  if (index === active) return 'active'
  return index < active ? 'past' : 'next'
}

const getSyncState = (
  isReady: boolean,
  isSynced: boolean,
  isPending: boolean
) => {
  if (!isReady) return undefined
  if (isPending) return 'pending'
  return isSynced ? 'synced' : 'plain'
}

function Notice(props: { children: string; onRetry?: () => void }) {
  return (
    <div className="grid flex-1 place-items-center gap-3 p-6 text-center">
      <p className={MESSAGE} role="status">
        {props.children}
      </p>
      {props.onRetry ? (
        <button
          type="button"
          onClick={props.onRetry}
          className="font-label focus-visible:outline-focus rounded-editorial h-9 cursor-pointer border-2 border-neutral-500 px-4 text-[11px] tracking-[0.16em] text-neutral-50 uppercase hover:border-neutral-50 focus-visible:outline-2"
        >
          Retry
        </button>
      ) : null}
    </div>
  )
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
        availableLayers={getAvailableLayers(props.lines)}
        offsetMs={props.offsetMs}
        isSynced={isReady && props.isSynced}
        syncState={getSyncState(isReady, props.isSynced, props.isPending)}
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
          {props.isPending || !props.isSynced ? (
            <LyricsBanner isPending={props.isPending && props.isSynced} />
          ) : null}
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
                    state={getState(index, props.activeIndex, props.isSynced)}
                    layers={props.layers}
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
