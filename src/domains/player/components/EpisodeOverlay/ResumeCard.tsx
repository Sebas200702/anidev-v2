/**
 * Ask-to-resume prompt over the video (FIG. 06, "Ask" variant).
 *
 * @module domains/player/components/EpisodeOverlay/ResumeCard
 * @remarks
 * The video is dimmed and a centered primary play button stands in for the paused
 * frame; the card sits bottom-left (max 340px) with the episode's still, the
 * question and the countdown line at its foot. Hovering or focusing the card
 * holds the countdown. The question is a polite live region.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconPlayerPlayFilled } from '@tabler/icons-react'
import { CARD_GROUND, CardBody } from './CardBody'
import { CENTER_BUTTON_CLASS } from './CenterPlay'
import { COMPACT_TICKET, LIGHT_TICKET, QUIET_GHOST_TICKET } from './Tickets'

/** Props of {@link ResumeCard}. */
export interface ResumeCardProps {
  /** Saved position, e.g. `04:02`. */
  savedLabel: string
  /** Episode it resumes, for the line over the question. */
  number?: number
  title?: string
  imageUrl?: string
  /** Whole seconds left before the card keeps the saved position. */
  seconds: number
  /** Share (0-1) of the countdown left. */
  remaining: number
  onContinue: () => void
  onRestart: () => void
  /** Reports hover or focus on the card: `true` holds the countdown. */
  onHold?: (isHeld: boolean) => void
}

/** Dim scrim plus the centered play of the ask variant. */
export function ResumeDim({
  onContinue,
}: Readonly<Pick<ResumeCardProps, 'onContinue'>>) {
  return (
    <>
      <div
        data-resume-dim
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-shade/45"
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <button
          type="button"
          aria-label={clientText('Continue playback')}
          onClick={onContinue}
          className={CENTER_BUTTON_CLASS}
        >
          <IconPlayerPlayFilled aria-hidden="true" className="size-7" />
        </button>
      </div>
    </>
  )
}

/** "Resume at 04:02?", shown when the preference is to ask. */
export function ResumeCard({
  savedLabel,
  number,
  title,
  imageUrl,
  seconds,
  remaining,
  onContinue,
  onRestart,
  onHold,
}: Readonly<ResumeCardProps>) {
  const episode =
    number === undefined ? undefined : clientText('Ep. {number}', { number })
  return (
    <fieldset
      aria-label={clientText('Resume playback')}
      onPointerEnter={() => onHold?.(true)}
      onPointerLeave={() => onHold?.(false)}
      onFocus={() => onHold?.(true)}
      onBlur={() => onHold?.(false)}
      className={`${CARD_GROUND} m-0`}
    >
      <CardBody
        imageUrl={imageUrl}
        meta={[episode, title].filter(Boolean).join(' · ') || undefined}
        title={
          <span aria-live="polite">
            {clientText('Resume at {time}?', { time: savedLabel })}
          </span>
        }
        remaining={remaining}
      >
        <button
          type="button"
          className={`${LIGHT_TICKET} ${COMPACT_TICKET} flex-1 justify-center`}
          onClick={onContinue}
        >
          {clientText('Continue ·')} {seconds} s
        </button>
        <button
          type="button"
          className={`${QUIET_GHOST_TICKET} max-sm:h-11 pointer-coarse:h-11`}
          onClick={onRestart}
        >
          {clientText('Start over')}
        </button>
      </CardBody>
    </fieldset>
  )
}
