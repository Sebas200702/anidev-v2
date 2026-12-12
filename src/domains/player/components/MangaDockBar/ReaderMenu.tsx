/**
 * ReaderMenu — popover list shared by the language, reading and fit menus.
 *
 * @module domains/player/components/MangaDockBar/ReaderMenu
 * @remarks
 * Opens upward from the docked bar (or downward from a top bar). Rows are
 * `menuitemradio`s; Escape closes the menu.
 */
import { IconCheck } from '@tabler/icons-react'
import type { ReactNode } from 'react'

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
  /** Anchor classes, above the bar by default. */
  className?: string
}

/** Popover with sectioned, checkable rows. */
export function ReaderMenu({
  label,
  sections,
  onClose,
  className = 'bottom-full left-0 mb-2',
}: ReaderMenuProps) {
  return (
    <div
      role="menu"
      aria-label={label}
      data-reader-menu
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className={`border-border-strong bg-surface-overlay shadow-lift rounded-editorial absolute z-20 w-72 max-w-[calc(100vw-2rem)] border-2 p-1.5 ${className}`}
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
              className="focus-visible:outline-focus rounded-editorial flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left text-sm text-neutral-100 hover:bg-white/10 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {row.icon}
              <span className="flex-1 truncate">{row.label}</span>
              {row.hint ? (
                <small className="font-label text-[10px] tracking-widest text-neutral-400 uppercase">
                  {row.hint}
                </small>
              ) : null}
              {row.isOn ? (
                <IconCheck
                  aria-hidden="true"
                  className="text-editorial-ink size-4"
                />
              ) : null}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
