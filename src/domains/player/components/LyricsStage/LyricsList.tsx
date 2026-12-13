/**
 * LyricsList — the scrolling list of lyric lines.
 *
 * @module domains/player/components/LyricsStage/LyricsList
 */
import type {
  LineSyncPlan,
  LyricLayer,
  LyricLine,
} from '@player/utils/lyric-timing'
import type { RefObject } from 'react'
import { LyricsLine } from './LyricsLine'
import type { LyricLineState } from './LyricsLine'

/** Props of {@link LyricsList}. */
export interface LyricsListProps {
  scrollRef: RefObject<HTMLDivElement | null>
  lines: LyricLine[]
  plan?: LineSyncPlan[]
  activeIndex: number
  isSynced: boolean
  layers: LyricLayer[]
  loadingLayers?: string[]
  isFullscreen?: boolean
  /** Karaoke variant: leaves room for the bottom bar. */
  isKaraoke?: boolean
  onSeekLine: (index: number) => void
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

/** Scroll container with one {@link LyricsLine} per line. */
export function LyricsList(props: LyricsListProps) {
  return (
    <div
      ref={props.scrollRef}
      data-karaoke-lyrics={props.isKaraoke || undefined}
      className="relative flex-1 [mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_86%,transparent)] overflow-y-auto px-8 py-3 [scrollbar-width:none] data-[karaoke-lyrics]:mb-24 max-sm:px-4"
    >
      <ol
        className={`mx-auto flex flex-col gap-2.5 ${
          props.isFullscreen ? 'max-w-4xl py-[40vh]' : 'py-[20%]'
        }`}
      >
        {props.lines.map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines have no id and never reorder
          <li key={`${index}-${line.timeMs ?? 0}`}>
            <LyricsLine
              lines={props.lines}
              index={index}
              plan={props.plan?.[index]}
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
  )
}
