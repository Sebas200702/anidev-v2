/**
 * EpisodeOverlayView — tickets and cards over the video, presentational.
 *
 * @module domains/player/components/EpisodeOverlay/EpisodeOverlayView
 * @remarks
 * The wrapper never blocks the video: only the tickets and cards take
 * pointer events. In fullscreen everything lifts above the compact bar.
 */
import {
  NextEpisodeCard,
  type NextEpisodeCardProps,
  ResumeCard,
  type ResumeCardProps,
} from './Cards'
import {
  RestartTicket,
  type RestartTicketProps,
  SkipTicket,
  type SkipTicketProps,
} from './Tickets'

/** Props of {@link EpisodeOverlayView}. */
export interface EpisodeOverlayViewProps {
  skip?: SkipTicketProps
  restart?: RestartTicketProps
  resumeCard?: ResumeCardProps
  nextCard?: NextEpisodeCardProps
  /** Lifts the stack above the fullscreen bar. */
  isFullscreen?: boolean
}

/** Over-video stack: skip ticket, resume prompt and next-episode card. */
export function EpisodeOverlayView({
  skip,
  restart,
  resumeCard,
  nextCard,
  isFullscreen,
}: EpisodeOverlayViewProps) {
  return (
    <>
      {restart ? (
        <div className="pointer-events-none absolute top-3 right-3">
          <RestartTicket {...restart} />
        </div>
      ) : null}
      <div
        className={`pointer-events-none absolute right-4 flex flex-col items-end gap-2 max-sm:left-2 max-sm:right-2 ${
          isFullscreen ? 'bottom-[88px]' : 'bottom-4'
        }`}
      >
        {resumeCard ? <ResumeCard {...resumeCard} /> : null}
        {nextCard ? <NextEpisodeCard {...nextCard} /> : null}
        {skip ? <SkipTicket {...skip} /> : null}
      </div>
    </>
  )
}
