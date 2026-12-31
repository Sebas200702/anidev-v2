/**
 * QueueButton — the quiet queue toggle of the docked episode bar.
 *
 * @module domains/player/components/EpisodeDockBar/QueueButton
 * @remarks
 * Shared-patterns 15.6: "Queue toggle" sits in the icon group. It focuses the
 * page's queue column and falls back to the drawer on pages without one.
 */
import { clientText } from '@shared/i18n/translate/client'
import { openQueue } from '@player/components/QueueDrawer/open-queue'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconList } from '@tabler/icons-react'

/** Icon button that reveals the queue. */
export function QueueButton() {
  return (
    <button
      type="button"
      aria-label={clientText('Queue')}
      className={`${QUIET_CLASS} lg:hidden`}
      onClick={openQueue}
    >
      <IconList aria-hidden="true" className="size-5" strokeWidth={1.75} />
    </button>
  )
}
