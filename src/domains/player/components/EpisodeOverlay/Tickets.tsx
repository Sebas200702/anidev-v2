/**
 * Over-video tickets: skip, resume and "from the start".
 *
 * @module domains/player/components/EpisodeOverlay/Tickets
 * @remarks
 * Transient tickets in the player's own button language (shared-patterns
 * 15.6): 36px, 2px border, mono caps. No status badge is ever drawn over the
 * video; these only appear for an action the viewer can take right now.
 */
import { IconChevronRight } from '@tabler/icons-react'
import type { ReactNode } from 'react'

const BASE =
  'font-label focus-visible:outline-focus pointer-events-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 px-3.5 text-xs tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

/** Dashed ticket on a dark scrim: skip and secondary actions. */
export const GHOST_TICKET = `${BASE} border-dashed border-neutral-50 bg-surface/60 text-neutral-50`

/** Light highlight: the primary action of an overlay. */
export const LIGHT_TICKET = `${BASE} border-neutral-50 bg-neutral-50 text-surface shadow-hard-sm`

/** Brand highlight: the resume prompt. */
export const BRAND_TICKET = `${BASE} border-brand-300 bg-brand-700 text-neutral-50 shadow-hard-sm`

/** Compact sizing for tickets inside the cards: 30px, 11px type. */
export const COMPACT_TICKET = 'h-[30px] px-3 text-[11px]'

/** Props of {@link SkipTicket}. */
export interface SkipTicketProps {
  /** Lowercase segment name, e.g. `opening`. */
  segment: string
  onSkip: () => void
}

/** «OMITIR APERTURA →», shown inside a skippable segment. */
export function SkipTicket({ segment, onSkip }: Readonly<SkipTicketProps>) {
  return (
    <button type="button" className={GHOST_TICKET} onClick={onSkip}>
      Skip {segment}
      <IconChevronRight aria-hidden="true" className="size-4" />
    </button>
  )
}

/** Quiet ghost (`tkv gh`): dashed `neutral-300`, the "Start over" ticket. */
export const QUIET_GHOST_TICKET = `${BASE} border-dashed border-neutral-300 bg-surface/60 text-neutral-50 h-[30px] px-3 text-[11px]`

/** Props of {@link RestartTicket}. */
export interface RestartTicketProps {
  onRestart: () => void
}

/** «DESDE EL INICIO», the short-lived ghost ticket after an automatic resume. */
export function RestartTicket({ onRestart }: Readonly<RestartTicketProps>) {
  return (
    <button type="button" className={QUIET_GHOST_TICKET} onClick={onRestart}>
      Start over
    </button>
  )
}

/** Card shell: `surface/92` blur, 2px `neutral-700` border, 300px wide. */
export function CardShell({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="bg-surface/92 pointer-events-auto relative flex w-75 max-w-full flex-col gap-1.5 overflow-hidden rounded-editorial border-2 border-neutral-700 p-2 backdrop-blur-sm max-sm:w-full">
      {children}
    </div>
  )
}
