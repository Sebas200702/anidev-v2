/**
 * Compact cards over the video: ask-to-resume and next episode.
 *
 * @module domains/player/components/EpisodeOverlay/Cards
 * @remarks
 * 300px wide, `surface/92` fill, 2px `neutral-700` border; the countdown is a
 * thin accent line (top of the resume card, bottom of the next thumbnail). Copy is plain product language.
 */
import {
  CardShell,
  COMPACT_TICKET,
  GHOST_TICKET,
  LIGHT_TICKET,
} from './Tickets'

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
}

/** "Resume at 04:02?", shown when the preference is to ask. */
export function ResumeCard({
  savedLabel,
  seconds,
  remaining,
  onContinue,
  onRestart,
}: ResumeCardProps) {
  return (
    <div className="bg-surface/92 pointer-events-auto relative w-75 max-w-full overflow-hidden rounded-editorial border-2 border-neutral-700 backdrop-blur-sm max-sm:w-full">
      <i
        aria-hidden="true"
        style={{ width: `${Math.max(remaining, 0) * 100}%` }}
        className="bg-brand-300 block h-0.75"
      />
      <div className="flex flex-col gap-2 p-2">
        <p className="font-label text-xs tracking-[0.14em] text-neutral-50 uppercase">
          Resume at <b className="text-editorial-ink">{savedLabel}</b>?
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={`${LIGHT_TICKET} ${COMPACT_TICKET} tracking-[0.08em]`}
            onClick={onContinue}
          >
            Continue · {seconds} s
          </button>
          <button
            type="button"
            className={`${GHOST_TICKET} ${COMPACT_TICKET} tracking-[0.08em]`}
            onClick={onRestart}
          >
            From the start
          </button>
        </div>
      </div>
    </div>
  )
}

/** Props of {@link NextEpisodeCard}. */
export interface NextEpisodeCardProps {
  number: number
  title: string
  imageUrl?: string
  seconds: number
  remaining: number
  onPlay: () => void
  onCancel: () => void
}

/** «SIGUIENTE · EP. 2», with a «REPRODUCIR YA · 8 S» ticket. */
export function NextEpisodeCard({
  number,
  title,
  imageUrl,
  seconds,
  remaining,
  onPlay,
  onCancel,
}: NextEpisodeCardProps) {
  return (
    <CardShell>
      <div className="flex items-center gap-2.5">
        <div className="bg-surface-raised relative aspect-video w-24 shrink-0 overflow-hidden rounded-editorial">
          {imageUrl ? (
            <img src={imageUrl} alt="" className="size-full object-cover" />
          ) : null}
          <i
            aria-hidden="true"
            style={{ width: `${Math.max(remaining, 0) * 100}%` }}
            className="bg-brand-300 absolute bottom-0 left-0 block h-0.75"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-label text-editorial-ink text-[10px] tracking-[0.16em] whitespace-nowrap uppercase">
            Next · Ep. {number}
          </span>
          <span className="truncate text-[13px] font-bold text-neutral-50">
            {title}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${LIGHT_TICKET} ${COMPACT_TICKET} flex-1 justify-center`}
          onClick={onPlay}
        >
          Play now · {seconds} s
        </button>
        <button
          type="button"
          className={`${GHOST_TICKET} ${COMPACT_TICKET}`}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </CardShell>
  )
}
