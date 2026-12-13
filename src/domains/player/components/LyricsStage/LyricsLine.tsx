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
  getLineSyllables,
  getLineWindow,
  stripWordTags,
} from '@player/utils/lyric-timing'
import type {
  LineSyncPlan,
  LyricLayer,
  LyricLine,
  LyricWord,
} from '@player/utils/lyric-timing'
import { Fragment, useMemo } from 'react'
import { LyricsWord } from './LyricsWord'

/** Where a line sits relative to the sung one. */
export type LyricLineState = 'past' | 'active' | 'next' | 'plain'

/** Props of {@link LyricsLine}. */
export interface LyricsLineProps {
  lines: LyricLine[]
  index: number
  /** Word-sync decision; `line` (or none) renders the line as one unit. */
  plan?: LineSyncPlan
  state: LyricLineState
  layers: LyricLayer[]
  /** Layers being translated: a skeleton bar stands in for the text. */
  loadingLayers?: string[]
  isFullscreen?: boolean
  onSeek?: (index: number) => void
}

/** Docked size, fullscreen size (music.html FIG. 01 and 06). */
const SIZE: Record<LyricLineState, [string, string]> = {
  past: ['text-xl', 'text-xl'],
  next: ['text-2xl', 'text-[26px]'],
  plain: ['text-xl', 'text-[26px]'],
  active: [
    'text-[38px] leading-[1.15] max-sm:text-[28px]',
    'text-[42px] leading-[1.15]',
  ],
}

const TONE: Record<LyricLineState, string> = {
  past: 'font-extrabold text-neutral-400',
  next: 'font-extrabold text-neutral-300',
  plain: 'font-semibold text-neutral-200',
  active: 'font-extrabold text-neutral-50',
}

const getLayerClass = (state: LyricLineState, position: number) => {
  if (state !== 'active') return 'text-sm font-normal text-neutral-400'
  return position === 0
    ? 'text-lg font-semibold text-neutral-200'
    : 'text-base font-semibold text-neutral-300'
}

/** One span per word: the fill is word-level only, no syllable pieces. */
const toCoarse = (plan: LineSyncPlan): LyricWord[] =>
  (plan.words ?? []).map((word) => ({
    ...word,
    syllables: [{ text: word.text, startMs: word.startMs, endMs: word.endMs }],
  }))

/** A lyric line with its language layers. */
export function LyricsLine({
  lines,
  index,
  plan,
  state,
  layers,
  loadingLayers = [],
  isFullscreen = false,
  onSeek,
}: LyricsLineProps) {
  const line = lines[index]
  const [main, ...others] = getLineLayers(line, layers)
  const isActive = state === 'active'
  const mainText = main.text
  const isOriginal = main.layer === 'original'
  const words = useMemo(() => {
    const window = isActive ? getLineWindow(lines, index) : undefined
    if (!window) return []
    // Real word timing belongs to the original text only.
    if (plan && line.words?.length)
      return plan.mode === 'word' && isOriginal ? toCoarse(plan) : []
    const source = isOriginal
      ? line
      : { ...line, text: mainText, words: undefined }
    return getLineSyllables(source, window)
  }, [isActive, lines, index, line, isOriginal, mainText, plan])
  const isSeekable = onSeek !== undefined && line.timeMs !== undefined
  const Tag = isSeekable ? 'button' : 'div'
  return (
    <Tag
      {...(isSeekable
        ? { type: 'button' as const, onClick: () => onSeek(index) }
        : {})}
      data-active={state === 'active'}
      aria-current={state === 'active' ? 'true' : undefined}
      className={`font-body focus-visible:outline-focus flex w-full flex-col gap-1 text-left transition-[color,font-size] duration-300 focus-visible:outline-2 motion-reduce:transition-none ${SIZE[state][isFullscreen ? 1 : 0]} ${TONE[state]} ${isSeekable ? 'cursor-pointer hover:text-neutral-50' : ''}`}
    >
      <span>
        {words.length > 0
          ? words.map((word, position) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: words repeat inside a line and never reorder
              <Fragment key={`${position}-${word.text}`}>
                {position > 0 ? ' ' : null}
                <LyricsWord word={word} isCoarse={plan !== undefined} />
              </Fragment>
            ))
          : stripWordTags(main.text)}
      </span>
      {others.map(({ layer, text }, position) => (
        <em
          key={layer}
          className={`font-body not-italic ${getLayerClass(state, position)}`}
        >
          {stripWordTags(text)}
        </em>
      ))}
      {loadingLayers
        .filter(
          (layer) =>
            layers.includes(layer) && !others.some((o) => o.layer === layer)
        )
        .map((layer) => (
          <span
            key={layer}
            data-lyric-skeleton=""
            aria-hidden="true"
            className="h-3.5 w-2/3 animate-pulse rounded-sm bg-neutral-700/60 motion-reduce:animate-none"
          />
        ))}
    </Tag>
  )
}
