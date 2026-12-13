/**
 * LyricsWord — one word of the active line, made of syllables.
 *
 * @module domains/player/components/LyricsStage/LyricsWord
 * @remarks
 * `data-state` (past | active | future) is toggled by `useKaraokeFill`.
 */
import type { LyricWord } from '@player/utils/lyric-timing'
import { LyricsSyllable } from './LyricsSyllable'

/** Props of {@link LyricsWord}. */
export interface LyricsWordProps {
  word: LyricWord
  /** Timing is coarse: no lift, scale or per-letter swell. */
  isCoarse?: boolean
}

/** A word with one span per syllable. */
export function LyricsWord({ word, isCoarse = false }: LyricsWordProps) {
  return (
    <span
      data-lyric-word=""
      data-state="future"
      data-start={word.startMs}
      data-end={word.endMs}
      data-coarse={isCoarse || undefined}
      className="lyric-word"
    >
      {word.syllables?.length
        ? word.syllables.map((syllable, position) => (
            <LyricsSyllable
              // biome-ignore lint/suspicious/noArrayIndexKey: syllables repeat and never reorder
              key={`${position}-${syllable.text}`}
              syllable={syllable}
              isCoarse={isCoarse}
            />
          ))
        : word.text}
    </span>
  )
}
