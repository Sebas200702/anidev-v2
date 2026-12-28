/**
 * GearButton — the settings gear of every player bar.
 *
 * @module domains/player/components/ControlBar/GearButton
 * @remarks Opens the settings aside. Open, it takes the brand border and
 * fill and turns 30°. `data-settings-trigger` lets the aside return focus
 * here and ignore presses on it when closing on an outside press.
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconSettings } from '@tabler/icons-react'

const GEAR = `${QUIET_CLASS} group border-2 border-transparent aria-expanded:border-brand-300 aria-expanded:bg-brand-950 aria-expanded:text-brand-300`

export interface GearButtonProps {
  isOpen?: boolean
  onClick: () => void
  /** Extra classes (the fullscreen bars use 44px buttons). */
  className?: string
}

export function GearButton({
  isOpen = false,
  onClick,
  className = '',
}: Readonly<GearButtonProps>) {
  return (
    <button
      type="button"
      aria-label={clientText('Settings')}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      data-settings-trigger
      className={`${GEAR} ${className}`}
      onClick={onClick}
    >
      <IconSettings
        aria-hidden="true"
        strokeWidth={1.75}
        className="size-5 transition-transform group-aria-expanded:rotate-30 motion-reduce:transition-none"
      />
    </button>
  )
}
