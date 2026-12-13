/**
 * Ask-to-resume prompt over the video (FIG. 06, "Ask" variant).
 *
 * @module domains/player/components/EpisodeOverlay/ResumeCard
 * @remarks
 * The video is dimmed and a centered round play stands in for the paused
 * frame; the compact card sits bottom-left (max 300px) with the countdown as
 * a thin `brand-300` line on top. Hovering or focusing the card holds the
 * countdown. The prompt text is a polite live region.
 */
import { IconPlayerPlayFilled } from '@tabler/icons-react'
import { COMPACT_TICKET, LIGHT_TICKET, QUIET_GHOST_TICKET } from './Tickets'

/** Props of {@link ResumeCard}. */
export interface ResumeCardProps {
  /** Saved position, e.g. `04:02`. */
  savedLabel: string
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
export function ResumeDim({ onContinue }: Pick<ResumeCardProps, 'onContinue'>) {
  return (
    <>
      <div
        data-resume-dim
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/45"
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <button
          type="button"
          aria-label="Continue playback"
          onClick={onContinue}
          className="focus-visible:outline-focus pointer-events-auto flex size-14 cursor-pointer items-center justify-center rounded-full border-2 border-neutral-700 bg-surface-raised/80 text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <IconPlayerPlayFilled aria-hidden="true" className="size-6" />
        </button>
      </div>
    </>
  )
}

/** "Resume at 04:02?", shown when the preference is to ask. */
export function ResumeCard({
  savedLabel,
  seconds,
  remaining,
  onContinue,
  onRestart,
  onHold,
}: ResumeCardProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot carry the card chrome
    <div
      role="group"
      aria-label="Resume playback"
      onPointerEnter={() => onHold?.(true)}
      onPointerLeave={() => onHold?.(false)}
      onFocus={() => onHold?.(true)}
      onBlur={() => onHold?.(false)}
      className="bg-surface/92 pointer-events-auto relative w-full max-w-75 overflow-hidden rounded-editorial border-2 border-neutral-700 backdrop-blur-sm"
    >
      <i
        aria-hidden="true"
        style={{ width: `${Math.max(remaining, 0) * 100}%` }}
        className="bg-brand-300 block h-0.75"
      />
      <div className="flex flex-col gap-2 p-2">
        <p
          aria-live="polite"
          className="font-label text-xs tracking-[0.14em] text-neutral-50 uppercase"
        >
          Resume at <b className="text-brand-300">{savedLabel}</b>?
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={`${LIGHT_TICKET} ${COMPACT_TICKET} flex-none justify-center px-2.5 text-[10px] tracking-[0.08em]`}
            onClick={onContinue}
          >
            Continue · {seconds} s
          </button>
          <button
            type="button"
            className={`${QUIET_GHOST_TICKET} px-2.5 text-[10px] tracking-[0.08em]`}
            onClick={onRestart}
          >
            Start over
          </button>
        </div>
      </div>
    </div>
  )
}
