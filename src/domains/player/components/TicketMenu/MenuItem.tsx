/**
 * MenuItem — one radio row of a ticket menu.
 *
 * @module domains/player/components/TicketMenu/MenuItem
 */
import { IconCheck } from '@tabler/icons-react'
import type { ReactNode } from 'react'

/** Props of {@link MenuItem}. */
export interface MenuItemProps {
  isChecked: boolean
  isDisabled?: boolean
  /** Why the row is disabled, shown as a hint under the label. */
  reason?: string
  onSelect: () => void
  children: ReactNode
}

/** Radio row; checked rows read in full contrast with a check at the right. */
export function MenuItem({
  isChecked,
  isDisabled,
  reason,
  onSelect,
  children,
}: Readonly<MenuItemProps>) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={isChecked}
      disabled={isDisabled}
      onClick={onSelect}
      className="font-body focus-visible:outline-focus flex w-full cursor-pointer flex-col items-start px-4 py-2 text-left text-sm text-neutral-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-checked:text-neutral-50"
    >
      <span className="flex w-full items-center gap-2">
        {children}
        <IconCheck
          aria-hidden="true"
          className={`text-brand-300 ml-auto size-4 ${isChecked ? '' : 'invisible'}`}
          strokeWidth={2}
        />
      </span>
      {reason ? (
        <span className="font-body text-xs text-neutral-400">{reason}</span>
      ) : null}
    </button>
  )
}
