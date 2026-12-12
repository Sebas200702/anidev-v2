/**
 * Compact cards over the video: ask-to-resume and next episode.
 *
 * @module domains/player/components/EpisodeOverlay/Cards
 * @remarks
 * 300px wide, `surface/85` fill, 2px border, the countdown as a thin accent
 * line along the bottom edge. Copy is plain product language.
 */
import { BRAND_TICKET, CardShell, GHOST_TICKET, LIGHT_TICKET } from './Tickets'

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

/** «¿Retomar en 04:02?», shown when the preference is to ask. */
export function ResumeCard({
  savedLabel,
  seconds,
  remaining,
  onContinue,
  onRestart,
}: ResumeCardProps) {
  return (
    <CardShell remaining={remaining}>
      <p className="font-label text-xs tracking-[0.14em] text-neutral-50 uppercase">
        ¿Retomar en {savedLabel}?
      </p>
      <div className="flex items-center gap-3">
        <button type="button" className={BRAND_TICKET} onClick={onContinue}>
          Continuar · {seconds} s
        </button>
        <button
          type="button"
          className="font-label focus-visible:outline-focus cursor-pointer text-[11px] tracking-[0.16em] text-neutral-300 uppercase hover:text-neutral-50 focus-visible:outline-2"
          onClick={onRestart}
        >
          Desde el inicio
        </button>
      </div>
    </CardShell>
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
    <CardShell remaining={remaining}>
      <div className="flex items-center gap-3">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="aspect-video w-24 shrink-0 rounded-editorial object-cover"
          />
        ) : (
          <i className="bg-surface-raised aspect-video w-24 shrink-0 rounded-editorial" />
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-label text-editorial-ink text-[10px] tracking-[0.2em] uppercase">
            Siguiente · Ep. {number}
          </span>
          <span className="truncate text-sm text-neutral-50">{title}</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" className={LIGHT_TICKET} onClick={onPlay}>
          Reproducir ya · {seconds} s
        </button>
        <button
          type="button"
          className={`${GHOST_TICKET} border-transparent bg-transparent`}
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>
    </CardShell>
  )
}
