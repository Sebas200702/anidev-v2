/**
 * MusicLyricsLines — the scrolling list of lyric lines.
 *
 * @module domains/music/components/music-lyrics/MusicLyricsLines
 * @remarks
 * A synced line shows its time and, while the song plays, the active one is
 * highlighted (`aria-current`, `data-active`, which the autoscroll reads).
 * With `onSeek` each timed line is a button; without it (not playing here, or
 * unsynced) lines are plain text.
 */
import type { LyricLine } from '@player/utils/lyric-timing'
import { formatClock } from '@player/utils/format-time'
import type { RefObject } from 'react'
import type { LyricTab, TranslationLayer } from './helpers'
import { getLineText } from './helpers'

export interface MusicLyricsLinesProps {
  lines: LyricLine[]
  isSynced: boolean
  tab: LyricTab
  layer: TranslationLayer
  activeIndex: number
  listRef?: RefObject<HTMLOListElement | null>
  onSeek?: (line: LyricLine) => void
}

const getRowClass = (isActive: boolean): string =>
  `flex w-full items-baseline gap-3 rounded-sm px-3 py-1.5 text-left text-[15px] ${
    isActive
      ? 'bg-brand-950 text-on-surface font-bold'
      : 'text-on-surface-muted'
  }`

export function MusicLyricsLines({
  lines,
  isSynced,
  tab,
  layer,
  activeIndex,
  listRef,
  onSeek,
}: MusicLyricsLinesProps) {
  return (
    <ol
      ref={listRef}
      data-music-lyric-lines
      className="border-border bg-surface-raised/40 rounded-editorial flex max-h-96 flex-col overflow-y-auto border p-2"
    >
      {lines.map((line, index) => {
        const isActive = isSynced && index === activeIndex
        const time =
          isSynced && line.timeMs !== undefined
            ? formatClock(line.timeMs / 1000)
            : undefined
        const body = (
          <>
            {time && (
              <time className="font-label text-on-surface-subtle w-12 shrink-0 text-xs tabular-nums">
                {time}
              </time>
            )}
            <span>{getLineText(line, tab, layer)}</span>
          </>
        )
        return (
          <li
            key={`${line.timeMs ?? 'p'}-${index}`}
            aria-current={isActive ? 'true' : undefined}
            data-active={isActive ? 'true' : undefined}
          >
            {onSeek && time ? (
              <button
                type="button"
                onClick={() => onSeek(line)}
                className={`${getRowClass(isActive)} hover:text-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-focus`}
              >
                {body}
              </button>
            ) : (
              <div className={getRowClass(isActive)}>{body}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
