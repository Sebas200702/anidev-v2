/**
 * LyricsWord — one word of the active line in word-sync mode.
 *
 * @module domains/player/components/LyricsStage/LyricsWord
 * @remarks
 * `useKaraokeFill` writes `--p` (0-100 %) and `data-state`
 * (past | active | future) on it: a continuous fill, nothing moves.
 */
import type { LyricWord } from '@player/utils/lyric-timing'

/** Props of {@link LyricsWord}. */
export interface LyricsWordProps {
  word: LyricWord
}

/** A word that fills as it is sung. */
export function LyricsWord({ word }: Readonly<LyricsWordProps>) {
  return (
    <span
      data-lyric-word=""
      data-state="future"
      data-start={word.startMs}
      data-end={word.endMs}
      className="lyric-word lyric-fill"
    >
      {word.text}
    </span>
  )
}
