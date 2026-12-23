/**
 * RulesButton — opens the host's permissions dialog.
 *
 * @module domains/party/components/RulesButton/RulesButton
 * @remarks
 * The dialog is part of the room's page; anywhere else the button goes there
 * and opens it (see `constants.ts`).
 */
import {
  RULES_HASH,
  RULES_MODAL_ID,
} from '@party/components/RoomHeader/constants'
import { usePartySession } from '@party/session'
import type { ReactNode } from 'react'

export function RulesButton({
  className,
  children,
}: Readonly<{ className: string; children: ReactNode }>) {
  const code = usePartySession((state) => state.code)
  const href = `/party/${code}`
  return location.pathname === href ? (
    <button
      type="button"
      data-modal-open={RULES_MODAL_ID}
      className={className}
    >
      {children}
    </button>
  ) : (
    <a href={href + RULES_HASH} className={className}>
      {children}
    </a>
  )
}
