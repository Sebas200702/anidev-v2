/**
 * MusicExtrasTickets — the SUEÑO and BUCLE A–B tickets of the music bar.
 *
 * @module domains/player/components/MusicExtras/MusicExtrasTickets
 * @remarks
 * SUEÑO opens the "Apagar en" / "Al llegar a" menu of music.html FIG. 08; the
 * A–B ticket is one control with three clicks (mark A, mark B, clear).
 * Presentational: the container passes the state and the callbacks.
 */
import { IconMoon, IconRepeat } from '@tabler/icons-react'
import { ToggleTicket } from '@player/components/MusicTickets/ToggleTicket'
import {
  MENU_HEADING_CLASS,
  MenuItem,
  TicketMenu,
} from '@player/components/TicketMenu'
import {
  SLEEP_MINUTE_CHOICES,
  type SleepChoice,
  type SleepMode,
} from '@player/utils/sleep-timer'

/** Props of {@link MusicExtrasTickets}. */
export interface MusicExtrasTicketsProps {
  sleep?: SleepMode
  /** Ticket value: `Apagado`, a countdown or the end-of-track wording. */
  sleepLabel: string
  /** Loop state: nothing marked, only A marked, or running. */
  loopStep: 'off' | 'a' | 'on'
  onSleep: (choice: SleepChoice) => void
  onCancelSleep: () => void
  onMarkLoop: () => void
}

const ICON = { 'aria-hidden': true, className: 'size-4', strokeWidth: 1.75 }

const LOOP_LABEL = { off: 'Bucle A–B', a: 'Marcar B', on: 'Quitar bucle' }

const getMinutesLabel = (minutes: number) =>
  minutes === 60 ? '1 hora' : `${minutes} minutos`

/** Sleep menu and loop ticket. */
export function MusicExtrasTickets(props: MusicExtrasTicketsProps) {
  const { sleep } = props
  return (
    <>
      <TicketMenu
        icon={<IconMoon {...ICON} />}
        label="Sueño"
        value={props.sleepLabel}
        menuLabel="Temporizador de sueño"
        isHighlighted={sleep !== undefined}
      >
        <p className={MENU_HEADING_CLASS}>Apagar en</p>
        {SLEEP_MINUTE_CHOICES.map((minutes) => (
          <MenuItem
            key={minutes}
            isChecked={false}
            onSelect={() => props.onSleep({ kind: 'time', minutes })}
          >
            {getMinutesLabel(minutes)}
          </MenuItem>
        ))}
        <p className={MENU_HEADING_CLASS}>Al llegar a</p>
        <MenuItem
          isChecked={sleep?.kind === 'track'}
          onSelect={() => props.onSleep({ kind: 'track' })}
        >
          Fin de la pista
        </MenuItem>
        <MenuItem
          isChecked={sleep?.kind === 'queue'}
          onSelect={() => props.onSleep({ kind: 'queue' })}
        >
          Fin de la cola
        </MenuItem>
        {sleep ? (
          <MenuItem isChecked={false} onSelect={props.onCancelSleep}>
            Desactivar
          </MenuItem>
        ) : null}
      </TicketMenu>
      <ToggleTicket
        icon={<IconRepeat {...ICON} />}
        label={LOOP_LABEL[props.loopStep]}
        isOn={props.loopStep !== 'off'}
        onToggle={props.onMarkLoop}
      />
    </>
  )
}
