/**
 * Notice that the sequel is about to start, in the next-episode card's design.
 *
 * @module domains/player/components/QueueEndNotice/NextSeasonCard
 * @remarks
 * Same shell and tickets as the next-episode card; the countdown is the thin
 * accent line, hidden under reduced motion (the button still counts the
 * seconds). A polite live region announces it to screen readers once.
 */
import {
  CardShell,
  COMPACT_TICKET,
  GHOST_TICKET,
  LIGHT_TICKET,
} from '@player/components/EpisodeOverlay/Tickets'

/** Props of {@link NextSeasonCard}. */
export interface NextSeasonCardProps {
  title: string
  /** Whole seconds left. */
  seconds: number
  /** Share (0-1) of the wait left. */
  remaining: number
  /** The wait the viewer chose, for the screen reader. */
  waitSeconds: number
  onPlay: () => void
  onCancel: () => void
}

/** «NEXT SEASON», the sequel's title and «PLAY NOW · 8 S» / «CANCEL». */
export function NextSeasonCard({
  title,
  seconds,
  remaining,
  waitSeconds,
  onPlay,
  onCancel,
}: Readonly<NextSeasonCardProps>) {
  return (
    <CardShell>
      <div role="status" aria-live="polite" className="sr-only">
        {`Next season: ${title}. Starts in ${waitSeconds} seconds. Press Escape to cancel.`}
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="font-label text-editorial-ink text-[10px] tracking-[0.16em] whitespace-nowrap uppercase">
          Next season
        </span>
        <span className="truncate text-[13px] font-bold text-neutral-50">
          {title}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${LIGHT_TICKET} ${COMPACT_TICKET} flex-1 justify-center`}
          onClick={onPlay}
        >
          {`Play now · ${seconds} s`}
        </button>
        <button
          type="button"
          className={`${GHOST_TICKET} ${COMPACT_TICKET}`}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
      <i
        aria-hidden="true"
        style={{ width: `${Math.max(remaining, 0) * 100}%` }}
        className="bg-brand-300 absolute bottom-0 left-0 block h-0.75 motion-reduce:hidden"
      />
    </CardShell>
  )
}
