/**
 * TicketMenu — a text ticket that opens a menu below or above it.
 *
 * @module domains/player/components/TicketMenu/TicketMenu
 * @remarks
 * `[icon] LABEL value ▾` (shared-patterns 15.6). The menu opens below the
 * ticket (or above it when there is no room, see `useMenuPlacement`), closes on Escape and outside clicks, and arrow keys move focus
 * between its rows. Presentational: the content comes as children.
 */
import { IconChevronDown } from '@tabler/icons-react'
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { MENU_CLASS, TICKET_CLASS } from './styles'
import { getMenuPositionClass, useMenuPlacement } from './use-menu-placement'

/** Focusing a row must never move the page scroll. */
const NO_SCROLL = { preventScroll: true }

/** Props of {@link TicketMenu}. */
export interface TicketMenuProps {
  icon: ReactNode
  label: string
  value: string
  /** Accessible name of the menu. */
  menuLabel: string
  isDisabled?: boolean
  /** Outlines the ticket in `brand-300` while its feature is on. */
  isHighlighted?: boolean
  /** Forces a side; `auto` (default) flips upward when there is no room below. */
  placement?: 'auto' | 'bottom' | 'top'
  children: ReactNode
}

/** Ticket plus its dropdown. */
export function TicketMenu({
  icon,
  label,
  value,
  menuLabel,
  isDisabled,
  isHighlighted,
  placement = 'auto',
  children,
}: TicketMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const position = useMenuPlacement(isOpen, rootRef, menuRef, placement)

  useEffect(() => {
    if (!isOpen) return
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', close)
    rootRef.current
      ?.querySelector<HTMLElement>('[role^="menuitem"]')
      ?.focus(NO_SCROLL)
    return () => document.removeEventListener('pointerdown', close)
  }, [isOpen])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      rootRef.current?.querySelector<HTMLElement>('button')?.focus(NO_SCROLL)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const rows = [
      ...(rootRef.current?.querySelectorAll<HTMLElement>(
        '[role^="menuitem"]'
      ) ?? []),
    ]
    const index = rows.indexOf(document.activeElement as HTMLElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    rows[(index + step + rows.length) % rows.length]?.focus(NO_SCROLL)
    event.preventDefault()
  }

  /** Picking a row closes the menu, as in every ticket of the mockups. */
  const closeOnPick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('[role^="menuitem"]'))
      setIsOpen(false)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`${label} ${value}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-disabled={isDisabled}
        onClick={() => !isDisabled && setIsOpen((open) => !open)}
        className={`${TICKET_CLASS} ${isHighlighted ? 'border-brand-300 text-editorial-ink' : ''}`}
      >
        <span
          aria-hidden="true"
          className={`group-aria-expanded/tk:text-editorial-ink ${isHighlighted ? 'text-editorial-ink' : 'text-neutral-300'}`}
        >
          {icon}
        </span>
        <span className="text-neutral-400 group-aria-expanded/tk:text-editorial-ink max-sm:hidden @max-xs:hidden">
          {label}
        </span>
        <span>{value}</span>
        <IconChevronDown
          aria-hidden="true"
          className="size-3.5"
          strokeWidth={2}
        />
      </button>
      {isOpen ? (
        <div
          ref={menuRef}
          role="menu"
          tabIndex={-1}
          onKeyDown={onKeyDown}
          onClick={closeOnPick}
          aria-label={menuLabel}
          style={{ maxHeight: position.maxHeight }}
          className={`${MENU_CLASS} ${getMenuPositionClass(position)}`}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
