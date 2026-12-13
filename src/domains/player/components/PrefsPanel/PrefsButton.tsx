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

/** Opens the preferences panel. */
export function PrefsButton() {
  return (
    <button
      type="button"
      aria-label="Preferencias"
      aria-haspopup="dialog"
      className={QUIET_CLASS}
      onClick={() => openPrefsPanel()}
    >
      <IconSettings aria-hidden="true" className="size-5" strokeWidth={1.75} />
    </button>
  )
}
