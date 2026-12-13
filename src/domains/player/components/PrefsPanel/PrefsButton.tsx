/**
 * PrefsButton — the settings icon of the player bars.
 *
 * @module domains/player/components/PrefsPanel/PrefsButton
 * @remarks
 * Imports only the panel's open-state store, so the bars never load the
 * panel itself (it is a lazy surface of the shell).
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { openPrefsPanel } from '@player/services/prefs-panel'
import { IconSettings } from '@tabler/icons-react'

/** Props of {@link PrefsButton}. */
export interface PrefsButtonProps {
  /** Replaces the quiet 36px button class (fullscreen uses 44px). */
  className?: string
}

/** Opens the preferences panel. */
export function PrefsButton({
  className = QUIET_CLASS,
}: Readonly<PrefsButtonProps>) {
  return (
    <button
      type="button"
      aria-label="Preferences"
      aria-haspopup="dialog"
      className={className}
      onClick={() => openPrefsPanel()}
    >
      <IconSettings aria-hidden="true" className="size-5" strokeWidth={1.75} />
    </button>
  )
}
