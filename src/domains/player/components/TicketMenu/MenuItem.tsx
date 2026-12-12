/**
 * MenuItem — one radio row of a ticket menu.
 *
 * @module domains/player/components/TicketMenu/MenuItem
 */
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

/** Radio row; checked rows read in full contrast with a leading dot. */
export function MenuItem({
  isChecked,
  isDisabled,
  reason,
  onSelect,
  children,
}: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={isChecked}
      disabled={isDisabled}
      onClick={onSelect}
      className="font-label focus-visible:outline-focus flex w-full cursor-pointer flex-col items-start px-3 py-2 text-left text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-checked:text-neutral-50"
    >
      <span className="flex items-center gap-2">
        <i
          aria-hidden="true"
          className={`size-1.5 rounded-full ${isChecked ? 'bg-brand-300' : 'bg-transparent'}`}
        />
        {children}
      </span>
      {reason ? (
        <span className="font-body pl-3.5 text-[11px] tracking-normal text-neutral-400 normal-case">
          {reason}
        </span>
      ) : null}
    </button>
  )
}
