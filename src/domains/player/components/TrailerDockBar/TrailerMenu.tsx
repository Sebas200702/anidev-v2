/**
 * TrailerMenu — a ticket that opens a radio menu downwards, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerMenu
 * @remarks
 * Follows shared-patterns 15.6: a 36px ticket with an icon, a menu below it
 * with radio items and an optional footnote. It closes on selection, Escape
 * and outside press.
 */
import { IconCheck } from '@tabler/icons-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  getMenuPositionClass,
  useMenuPlacement,
} from '../TicketMenu/use-menu-placement'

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
  items: readonly TrailerMenuItem[]
  footnote?: string
  /** Disables the ticket; the reason stays readable as its tooltip. */
  disabledReason?: string
  onSelect: (id: string) => void
}

export const TICKET =
  'font-label focus-visible:outline-focus inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 border-neutral-500 px-3 text-[11px] tracking-[0.16em] text-neutral-50 uppercase transition-colors hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:text-neutral-400 aria-disabled:hover:border-neutral-500'

/** Ticket plus dropdown menu. */
export function TrailerMenu(props: TrailerMenuProps) {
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
        title={props.disabledReason}
        className={TICKET}
        onClick={() => !isDisabled && setIsOpen((open) => !open)}
      >
        {props.children}
      </button>
      {isOpen ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={props.title}
          className={`border-border-strong bg-surface-raised shadow-lift absolute z-20 w-56 rounded-editorial border-2 p-1 ${getMenuPositionClass(position)}`}
        >
          <p className="font-label px-3 py-2 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
            {props.title}
          </p>
          {props.items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              aria-checked={item.isChecked}
              className="focus-visible:outline-focus flex h-9 w-full cursor-pointer items-center gap-2 rounded-editorial px-3 text-left text-sm text-neutral-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-checked:text-neutral-50"
              onClick={() => {
                props.onSelect(item.id)
                setIsOpen(false)
              }}
            >
              <span className="flex-1 truncate">{item.label}</span>
              {item.hint ? (
                <span className="font-label text-[10px] text-neutral-400 uppercase">
                  {item.hint}
                </span>
              ) : null}
              {item.isChecked ? (
                <IconCheck aria-hidden="true" className="size-4" />
              ) : null}
            </button>
          ))}
          {props.footnote ? (
            <p className="px-3 py-2 text-xs text-neutral-400">
              {props.footnote}
            </p>
          ) : null}
        </div>
      ) : null}
    </span>
  )
}
