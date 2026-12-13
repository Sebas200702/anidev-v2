/**
 * TrailerMenu — a ticket that opens a radio menu downwards, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerMenu
 * @remarks
 * Follows shared-patterns 15.6: a 36px ticket with an icon, a menu below it
 * with radio items and an optional footnote. It closes on selection, Escape
 * and outside press.
 */
import { IconCheck, IconChevronDown } from '@tabler/icons-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  getMenuPositionClass,
  MENU_CLASS,
  MENU_HEADING_CLASS,
  TICKET_CLASS,
  useMenuPlacement,
} from '@player/components/TicketMenu'

/** One radio entry. */
export interface TrailerMenuItem {
  id: string
  label: string
  isChecked: boolean
  /** Small right-side tag (for example `Auto`). */
  hint?: string
}

/** Props of {@link TrailerMenu}. */
export interface TrailerMenuProps {
  /** Ticket content (icon plus text). */
  children: ReactNode
  title: string
  /** Current value; with `title` it names the ticket for assistive tech. */
  valueLabel?: string
  items: readonly TrailerMenuItem[]
  footnote?: string
  /** Width class of the menu (default `w-52`). */
  widthClass?: string
  /** Disables the ticket; the reason stays readable as its tooltip. */
  disabledReason?: string
  onSelect: (id: string) => void
}

/** Ticket plus dropdown menu. */
export function TrailerMenu(props: Readonly<TrailerMenuProps>) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLSpanElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const position = useMenuPlacement(isOpen, rootRef, menuRef)
  const isDisabled = props.disabledReason !== undefined

  useEffect(() => {
    if (!isOpen) return
    const onPress = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  return (
    <span ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-disabled={isDisabled}
        aria-label={
          props.valueLabel ? `${props.title} ${props.valueLabel}` : props.title
        }
        title={props.disabledReason ?? props.title}
        className={`${TICKET_CLASS} group`}
        onClick={() => !isDisabled && setIsOpen((open) => !open)}
      >
        {props.children}
        {isDisabled ? null : (
          <IconChevronDown
            aria-hidden="true"
            className="-ml-0.5 size-3.5"
            strokeWidth={2}
          />
        )}
      </button>
      {isOpen ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={props.title}
          className={`${MENU_CLASS} ${props.widthClass ?? 'w-52'} ${getMenuPositionClass(position)}`}
        >
          <p className={MENU_HEADING_CLASS}>{props.title}</p>
          {props.items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              aria-checked={item.isChecked}
              className="focus-visible:outline-focus flex min-h-9 w-full cursor-pointer items-center gap-2.5 px-4 py-2 text-left text-sm font-semibold text-neutral-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-checked:text-neutral-50"
              onClick={() => {
                props.onSelect(item.id)
                setIsOpen(false)
              }}
            >
              <span className="flex-1 truncate">{item.label}</span>
              {item.hint ? (
                <span className="font-label text-[10px] tracking-[0.14em] text-neutral-400 uppercase">
                  {item.hint}
                </span>
              ) : null}
              {item.isChecked ? (
                <IconCheck
                  aria-hidden="true"
                  className="text-editorial-ink size-4"
                />
              ) : null}
            </button>
          ))}
          {props.footnote ? (
            <p className="px-4 py-1.5 text-xs text-neutral-400">
              {props.footnote}
            </p>
          ) : null}
        </div>
      ) : null}
    </span>
  )
}
