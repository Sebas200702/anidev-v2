/**
 * Notice that the sequel is about to start, in the next-episode card's design.
 *
 * @module domains/player/components/QueueEndNotice/NextSeasonCard
 * @remarks
 * Same body and tickets as the next-episode card, with the sequel's poster;
 * the countdown line is hidden under reduced motion (the button still counts the
 * seconds). A polite live region announces it to screen readers once.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  CARD_GROUND,
  CardBody,
} from '@player/components/EpisodeOverlay/CardBody'
import {
  COMPACT_TICKET,
  GHOST_TICKET,
  LIGHT_TICKET,
} from '@player/components/EpisodeOverlay/Tickets'

/** Props of {@link NextSeasonCard}. */
export interface NextSeasonCardProps {
  title: string
  /** Artwork of the sequel. */
  imageUrl?: string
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
  imageUrl,
  seconds,
  remaining,
  waitSeconds,
  onPlay,
  onCancel,
}: Readonly<NextSeasonCardProps>) {
  return (
    <div className={CARD_GROUND}>
      <div role="status" aria-live="polite" className="sr-only">
        {clientText(
          'Next season: {title}. Starts in {seconds} seconds. Press Escape to cancel.',
          { title, seconds: waitSeconds }
        )}
      </div>
      <CardBody
        imageUrl={imageUrl}
        isPoster
        meta={clientText('Next season')}
        title={title}
        remaining={remaining}
        isLineStill
      >
        <button
          type="button"
          className={`${LIGHT_TICKET} ${COMPACT_TICKET} flex-1 justify-center`}
          onClick={onPlay}
        >
          {clientText('Play now · {seconds} s', { seconds })}
        </button>
        <button
          type="button"
          className={`${GHOST_TICKET} ${COMPACT_TICKET}`}
          onClick={onCancel}
        >
          {clientText('Cancel')}
        </button>
      </CardBody>
    </div>
  )
}
