/**
 * LyricsLine — one line of the lyric view.
 *
 * @module domains/player/components/LyricsStage/LyricsLine
 * @remarks
 * Every synced line has the same layout box (same font size, line height,
 * wrapping and translation rows); the sung one is emphasised with
 * `transform: scale()`, colour and opacity only (`styles/lyrics.css`), so
 * activating a line never moves its neighbours. With word sync on, the
 * active line's words fill as they are sung (`--p`, written by
 * `useKaraokeFill`). The layers the viewer turned on stack under the main
 * text. Clicking a synced line seeks to it.
 */
import { getLineLayers, stripWordTags } from '@player/utils/lyric-timing'
import type {
  LineSyncPlan,
  LyricLayer,
  LyricLine,
} from '@player/utils/lyric-timing'
import { Fragment } from 'react'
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
  // Real word timing belongs to the original text only.
  const words =
    isActive && main.layer === 'original' && plan?.mode === 'word'
      ? (plan.words ?? [])
      : []
  const isSeekable = onSeek !== undefined && line.timeMs !== undefined
  const Tag = isSeekable ? 'button' : 'div'
  return (
    <Tag
      {...(isSeekable
        ? { type: 'button' as const, onClick: () => onSeek(index) }
        : {})}
      data-active={isActive}
      data-state={state}
      data-fullscreen={isFullscreen || undefined}
      data-seekable={isSeekable || undefined}
      aria-current={isActive ? 'true' : undefined}
      className="lyric-line focus-visible:outline-focus focus-visible:outline-2"
    >
      <span className="lyric-body">
        <span className="lyric-main">
          {words.length > 0
            ? words.map((word, position) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: words repeat inside a line and never reorder
                <Fragment key={`${position}-${word.text}`}>
                  {position > 0 ? ' ' : null}
                  <LyricsWord word={word} />
                </Fragment>
              ))
            : stripWordTags(main.text)}
        </span>
        {others.map(({ layer, text }) => (
          <em key={layer} className="lyric-tr">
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
              className="lyric-tr"
            >
              <i className="lyric-skeleton" />
            </span>
          ))}
      </span>
    </Tag>
  )
}
