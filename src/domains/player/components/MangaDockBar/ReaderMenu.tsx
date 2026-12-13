/**
 * ReaderMenu — popover list shared by the language, reading and fit menus.
 *
 * @module domains/player/components/MangaDockBar/ReaderMenu
 * @remarks
 * Opens downward from its ticket (flips upward when there is no room, or
 * always upward in fullscreen). Rows are `menuitemradio`s; the selected row
 * is tinted `brand-950` with `brand-300` ink; Escape closes the menu.
 */
import {
  getMenuPositionClass,
  useMenuPlacement,
} from '@player/components/TicketMenu'
import { type ReactNode, useLayoutEffect, useRef } from 'react'

/** One selectable row. */
export interface ReaderMenuRow {
  id: string
  label: string
  hint?: string
  isOn: boolean
  isDisabled?: boolean
  icon?: ReactNode
}

/** Section of rows with an optional caption. */
export interface ReaderMenuSection {
  caption?: string
  rows: readonly ReaderMenuRow[]
  onPick: (id: string) => void
}

/** Props of {@link ReaderMenu}. */
export interface ReaderMenuProps {
  label: string
  sections: readonly ReaderMenuSection[]
  onClose: () => void
  /** Forces a side; `auto` flips upward when there is no room below. */
  placement?: 'auto' | 'top' | 'bottom'
  /** Quiet line under the rows, e.g. why a pick did nothing. */
  notice?: string | null
}

/** Popover with sectioned, checkable rows. */
export function ReaderMenu({
  label,
  sections,
  onClose,
  placement = 'auto',
  notice,
}: Readonly<ReaderMenuProps>) {
  const menuRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    anchorRef.current = menuRef.current?.parentElement ?? null
  }, [])
  const position = useMenuPlacement(true, anchorRef, menuRef, placement)
  return (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      aria-label={label}
      data-reader-menu
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className={`bg-surface-overlay shadow-lift rounded-editorial absolute z-20 flex min-w-72 max-w-[calc(100vw-2rem)] flex-col border-2 border-neutral-500 p-1.5 ${getMenuPositionClass(position)}`}
    >
      {sections.map((section) => (
        <div key={section.caption ?? 'rows'}>
          {section.caption ? (
            <p className="font-label px-2.5 pt-2 pb-1 text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
              {section.caption}
            </p>
          ) : null}
          {section.rows.map((row) => (
            <button
              key={row.id}
              type="button"
              role="menuitemradio"
              aria-checked={row.isOn}
              disabled={row.isDisabled}
              onClick={() => section.onPick(row.id)}
              className="focus-visible:outline-focus group rounded-editorial flex w-full cursor-pointer items-center gap-2.5 justify-between px-2.5 py-2 text-left text-sm text-neutral-200 hover:bg-white/10 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 aria-checked:bg-brand-950 aria-checked:text-editorial-ink"
            >
              {row.icon}
              <span className="flex-1 truncate">{row.label}</span>
              {row.hint ? (
                <small className="font-label group-aria-checked:text-editorial-ink text-[11px] tracking-[0.12em] text-neutral-400 uppercase">
                  {row.hint}
                </small>
              ) : null}
            </button>
          ))}
        </div>
      ))}
      {notice ? (
        <output className="block px-2.5 py-2 text-xs text-neutral-300">
          {notice}
        </output>
      ) : null}
    </div>
  )
}
