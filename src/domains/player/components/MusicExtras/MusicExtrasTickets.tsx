/**
 * MusicExtrasTickets — the SLEEP and LOOP A–B tickets of the music bar.
 *
 * @module domains/player/components/MusicExtras/MusicExtrasTickets
 * @remarks
 * SLEEP opens the "Turn off in" / "When it reaches" menu of music.html FIG. 08; the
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
  /** Ticket value: `Off`, a countdown or the end-of-track wording. */
  sleepLabel: string
  /** Loop state: nothing marked, only A marked, or running. */
  loopStep: 'off' | 'a' | 'on'
  onSleep: (choice: SleepChoice) => void
  onCancelSleep: () => void
  onMarkLoop: () => void
}

const ICON = { 'aria-hidden': true, className: 'size-4', strokeWidth: 1.75 }

const LOOP_LABEL = { off: 'Loop A–B', a: 'Set B', on: 'Clear loop' }

const getMinutesLabel = (minutes: number) =>
  minutes === 60 ? '1 hour' : `${minutes} minutes`

/** Sleep menu and loop ticket. */
export function MusicExtrasTickets(props: Readonly<MusicExtrasTicketsProps>) {
  const { sleep } = props
  return (
    <>
      <TicketMenu
        icon={<IconMoon {...ICON} />}
        label="Sleep"
        value={props.sleepLabel}
        menuLabel="Sleep timer"
        isHighlighted={sleep !== undefined}
      >
        <p className={MENU_HEADING_CLASS}>Turn off in</p>
        {SLEEP_MINUTE_CHOICES.map((minutes) => (
          <MenuItem
            key={minutes}
            isChecked={false}
            onSelect={() => props.onSleep({ kind: 'time', minutes })}
          >
            {getMinutesLabel(minutes)}
          </MenuItem>
        ))}
        <p className={MENU_HEADING_CLASS}>When it reaches</p>
        <MenuItem
          isChecked={sleep?.kind === 'track'}
          onSelect={() => props.onSleep({ kind: 'track' })}
        >
          End of track
        </MenuItem>
        <MenuItem
          isChecked={sleep?.kind === 'queue'}
          onSelect={() => props.onSleep({ kind: 'queue' })}
        >
          End of queue
        </MenuItem>
        {sleep ? (
          <MenuItem isChecked={false} onSelect={props.onCancelSleep}>
            Turn off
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
