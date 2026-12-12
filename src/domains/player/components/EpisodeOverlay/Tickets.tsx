/**
 * Over-video tickets: skip, resume and "from the start".
 *
 * @module domains/player/components/EpisodeOverlay/Tickets
 * @remarks
 * Transient tickets in the player's own button language (shared-patterns
 * 15.6): 36px, 2px border, mono caps. No status badge is ever drawn over the
 * video; these only appear for an action the viewer can take right now.
 */
import { IconPlayerSkipForwardFilled } from '@tabler/icons-react'
import type { ReactNode } from 'react'

const BASE =
  'font-label focus-visible:outline-focus pointer-events-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 px-3 text-xs tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

/** Dashed ticket on a dark scrim: skip and secondary actions. */
export const GHOST_TICKET = `${BASE} border-dashed border-neutral-50 bg-surface/60 text-neutral-50`

/** Light highlight: the primary action of an overlay. */
export const LIGHT_TICKET = `${BASE} border-neutral-50 bg-neutral-50 text-surface shadow-hard-sm`

/** Brand highlight: the resume prompt. */
export const BRAND_TICKET = `${BASE} border-brand-300 bg-brand-700 text-neutral-50 shadow-hard-sm`

/** Props of {@link SkipTicket}. */
export interface SkipTicketProps {
  /** Lowercase segment name, e.g. `apertura`. */
  segment: string
  onSkip: () => void
}

/** «OMITIR APERTURA →», shown inside a skippable segment. */
export function SkipTicket({ segment, onSkip }: SkipTicketProps) {
  return (
    <button type="button" className={GHOST_TICKET} onClick={onSkip}>
      Omitir {segment}
      <IconPlayerSkipForwardFilled aria-hidden="true" className="size-3.5" />
    </button>
  )
}

/** Props of {@link RestartTicket}. */
export interface RestartTicketProps {
  onRestart: () => void
}

/** «DESDE EL INICIO», the short-lived ghost ticket after an automatic resume. */
export function RestartTicket({ onRestart }: RestartTicketProps) {
  return (
    <button type="button" className={GHOST_TICKET} onClick={onRestart}>
      Desde el inicio
    </button>
  )
}

/** Props of {@link CardLine}. */
export interface CardLineProps {
  /** Share (0-1) of the countdown left. */
  remaining: number
  children: ReactNode
}

/** Card shell with the thin countdown line along its bottom edge. */
export function CardShell({ remaining, children }: CardLineProps) {
  return (
    <div className="bg-surface/85 pointer-events-auto relative flex w-75 max-w-full flex-col gap-3 overflow-hidden rounded-editorial border-2 border-neutral-500 p-3 max-sm:w-full">
      {children}
      <i
        aria-hidden="true"
        style={{ width: `${Math.max(remaining, 0) * 100}%` }}
        className="bg-brand-300 absolute bottom-0 left-0 h-0.75"
      />
    </div>
  )
}
