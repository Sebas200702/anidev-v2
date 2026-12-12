/**
 * "Skip opening/ending" button shown while a skippable chapter plays.
 *
 * @module anime/components/videojs-episode-player/skip-segment-button
 * @remarks
 * Video.js 10 ships no skip control: this derives the active chapter from
 * `chaptersCues` and seeks to its end.
 */
import { usePlayer } from './episode-player-store'
import { resolveSkipAction } from '@player/engines/episode/chapters'
import { isSkippableChapter, useActiveChapter } from './use-active-chapter'

interface SkipSegmentButtonProps {
  /** Chapter titles (case-insensitive) that may be skipped. */
  skippable: readonly string[]
  /** Next episode link; an ending that runs to the end navigates there. */
  nextEpisodeHref?: string
}

export const SkipSegmentButton = ({
  skippable,
  nextEpisodeHref,
}: SkipSegmentButtonProps) => {
  const store = usePlayer()
  const duration = usePlayer((s) => s.duration)
  const active = useActiveChapter()

  if (!active || !isSkippableChapter(active.text, skippable)) return null
  const action = resolveSkipAction(active, duration, nextEpisodeHref)

  return (
    <button
      type="button"
      onClick={() =>
        action.kind === 'next-episode'
          ? window.location.assign(action.href)
          : void store.seek(action.to)
      }
      className="absolute right-5 bottom-24 z-10 h-11 rounded-[2px] border-2 border-neutral-50 bg-neutral-50 px-4 font-label text-xs uppercase tracking-[0.18em] text-neutral-950 shadow-[4px_4px_0_var(--color-brand-700)]"
    >
      {action.label} ›
    </button>
  )
}
