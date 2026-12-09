/**
 * Active chapter cue for the current playback position.
 *
 * @module anime/components/videojs-episode-player/use-active-chapter
 */
import { usePlayer } from './episode-player-store'

/** Chapter titles that count as skippable segments by default. */
export const SKIPPABLE_CHAPTERS = ['opening', 'ending'] as const

/** Whether a chapter title names a skippable segment (case-insensitive). */
export const isSkippableChapter = (
  text: string,
  skippable: readonly string[] = SKIPPABLE_CHAPTERS
): boolean =>
  skippable.some((name) => name.toLowerCase() === text.toLowerCase())

/** Returns the chapter cue that contains the current time, if any. */
export const useActiveChapter = () => {
  const currentTime = usePlayer((s) => s.currentTime)
  const chapters = usePlayer((s) => s.chaptersCues)
  return chapters?.find(
    (cue) => currentTime >= cue.startTime && currentTime < cue.endTime
  )
}
