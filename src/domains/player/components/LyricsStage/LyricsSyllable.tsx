/**
 * LyricsSyllable — one sung syllable of the active line.
 *
 * @module domains/player/components/LyricsStage/LyricsSyllable
 * @remarks
 * `useKaraokeFill` writes `--p`, `--k` and `data-state` on it: the sung
 * syllable lifts, grows and glows, then eases back to rest. A syllable sung for a long time is
 * split into letters that each sweep and swell (`--p`, `--k`) in a stagger.
 */
import { getSyllableLetters } from '@player/utils/lyric-timing'
import type { LyricSyllable } from '@player/utils/lyric-timing'

/** Props of {@link LyricsSyllable}. */
export interface LyricsSyllableProps {
  syllable: LyricSyllable
  /** Skips the per-letter swell. */
  isCoarse?: boolean
}

/** A syllable, or its letters when it is held. */
export function LyricsSyllable({
  syllable,
  isCoarse = false,
}: LyricsSyllableProps) {
  const letters = isCoarse ? undefined : getSyllableLetters(syllable)
  return (
    <span
      data-lyric-syl=""
      data-state="future"
      data-start={syllable.startMs}
      data-end={syllable.endMs}
      className={letters ? 'lyric-syl' : 'lyric-syl lyric-fill'}
    >
      {letters
        ? letters.map((letter, position) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: letters repeat and never reorder
              key={`${position}-${letter}`}
              data-lyric-letter=""
              className="lyric-letter"
            >
              {letter}
            </span>
          ))
        : syllable.text}
    </span>
  )
}
