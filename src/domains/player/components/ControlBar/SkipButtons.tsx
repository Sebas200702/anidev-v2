/**
 * SkipButtons — previous and next of every docked bar.
 *
 * @module domains/player/components/ControlBar/SkipButtons
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { useRoomSession } from '@player/services/room-session'
import {
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { LOCKED_CLASS, lockedLabel } from './locked'

/** Props of {@link SkipButtons}. */
export interface SkipButtonsProps {
  onPrevious: () => void
  onNext: () => void
  /** Something precedes the current item (default `true`). */
  canPrevious?: boolean
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  /** In a room: this person may not skip; the press asks instead. */
  isLocked?: boolean
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

export function SkipButtons({
  onPrevious,
  onNext,
  canPrevious = true,
  canNext = true,
  isLocked = false,
}: Readonly<SkipButtonsProps>) {
  // Nothing to press where it cannot even be asked for.
  const isOff = useRoomSession((state) => state.off.includes('skip'))
  if (isOff) return null
  const look = isLocked ? `${QUIET_CLASS} ${LOCKED_CLASS}` : QUIET_CLASS
  return (
    <>
      <button
        type="button"
        aria-label={lockedLabel(clientText('Previous'), isLocked)}
        disabled={!canPrevious && !isLocked}
        className={look}
        onClick={onPrevious}
      >
        <IconPlayerSkipBackFilled {...ICON} />
      </button>
      <button
        type="button"
        aria-label={lockedLabel(clientText('Next'), isLocked)}
        disabled={!canNext && !isLocked}
        className={look}
        onClick={onNext}
      >
        <IconPlayerSkipForwardFilled {...ICON} />
      </button>
    </>
  )
}
