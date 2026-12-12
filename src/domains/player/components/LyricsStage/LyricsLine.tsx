/**
 * LyricsLine — one line of the lyric view.
 *
 * @module domains/player/components/LyricsStage/LyricsLine
 * @remarks
 * Past and upcoming lines are dim; the active one is large and its words fill
 * with the brand tint as they are sung (`--p`, written by `useKaraokeFill`).
 * The layers the viewer turned on stack under the main text. Clicking a
 * synced line seeks to it.
 */
import {
  getLineLayers,
  getLineWindow,
  parseWords,
  stripWordTags,
} from '@player/utils/lyric-timing'
import type { LyricLayer, LyricLine } from '@player/utils/lyric-timing'

/** Where a line sits relative to the sung one. */
export type LyricLineState = 'past' | 'active' | 'next' | 'plain'

/** Props of {@link LyricsLine}. */
export interface LyricsLineProps {
  lines: LyricLine[]
  index: number
  state: LyricLineState
  layers: LyricLayer[]
  isFullscreen?: boolean
  onSeek?: (index: number) => void
}

const SIZE: Record<LyricLineState, [string, string]> = {
  past: ['text-lg text-neutral-400', 'text-3xl'],
  next: ['text-xl text-neutral-300', 'text-4xl'],
  plain: ['text-lg text-neutral-200', 'text-3xl'],
  active: ['text-[28px] text-neutral-50 max-sm:text-2xl', 'text-5xl'],
}

const WORD =
  'bg-[linear-gradient(90deg,var(--color-brand-300)_var(--p,0%),var(--color-neutral-50)_var(--p,0%))] bg-clip-text text-transparent'

/** A lyric line with its language layers. */
export function LyricsLine({
  lines,
  index,
  state,
  layers,
  isFullscreen = false,
  onSeek,
}: LyricsLineProps) {
  const line = lines[index]
  const [main, ...others] = getLineLayers(line, layers)
  const window = state === 'active' ? getLineWindow(lines, index) : undefined
  const words = window
    ? parseWords(main.text, window.startMs, window.endMs)
    : []
  const isSeekable = onSeek !== undefined && line.timeMs !== undefined
  const Tag = isSeekable ? 'button' : 'div'
  return (
    <Tag
      {...(isSeekable
        ? { type: 'button' as const, onClick: () => onSeek(index) }
        : {})}
      data-active={state === 'active'}
      aria-current={state === 'active' ? 'true' : undefined}
      className={`font-body focus-visible:outline-focus flex w-full flex-col gap-1 text-left leading-tight font-bold transition-[color,font-size] duration-300 focus-visible:outline-2 motion-reduce:transition-none ${SIZE[state][isFullscreen ? 1 : 0]} ${isSeekable ? 'cursor-pointer hover:text-neutral-50' : ''}`}
    >
      <span>
        {words.length > 0
          ? words.map((word, position) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: words repeat inside a line and never reorder
                key={`${position}-${word.text}`}
                data-lyric-word=""
                data-start={word.startMs}
                data-end={word.endMs}
                className={WORD}
              >
                {`${word.text} `}
              </span>
            ))
          : stripWordTags(main.text)}
      </span>
      {others.map(({ layer, text }) => (
        <em
          key={layer}
          className="font-body text-base font-semibold text-neutral-300 not-italic"
        >
          {stripWordTags(text)}
        </em>
      ))}
    </Tag>
  )
}
