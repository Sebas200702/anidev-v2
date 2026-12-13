/**
 * ToggleTicket — an on/off text ticket.
 *
 * @module domains/player/components/MusicTickets/ToggleTicket
 */
import type { ReactNode } from 'react'
import { TICKET_CLASS } from '@player/components/TicketMenu'

/** Props of {@link ToggleTicket}. */
export interface ToggleTicketProps {
  icon: ReactNode
  label: string
  isOn: boolean
  onToggle: () => void
}

/** `[icon] LABEL ON|OFF` ticket that reads as pressed while on. */
export function ToggleTicket({
  icon,
  label,
  isOn,
  onToggle,
}: ToggleTicketProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onToggle}
      className={`${TICKET_CLASS} group aria-pressed:border-brand-300 aria-pressed:bg-brand-950 aria-pressed:text-editorial-ink`}
    >
      <span aria-hidden="true" className="text-neutral-300">
        {icon}
      </span>
      <span className="text-neutral-400 group-aria-pressed:text-inherit @max-xs:hidden">
        {label}
      </span>
      <b className="font-bold">{isOn ? 'ON' : 'OFF'}</b>
    </button>
  )
}
