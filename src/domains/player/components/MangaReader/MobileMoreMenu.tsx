/**
 * MobileMoreMenu — the "⋯" overflow of the fullscreen top bar on a phone.
 *
 * @module domains/player/components/MangaReader/MobileMoreMenu
 * @remarks
 * Mockup FIG. 35: below `sm` the top bar keeps back, title and language;
 * reading, settings, queue and exit move behind this menu.
 */
import { IconDots } from '@tabler/icons-react'
import { useState } from 'react'
import { ICON_BUTTON } from './immersive-styles'

/** One action of the menu. */
export interface MobileMoreItem {
  label: string
  onSelect: () => void
}

/** Props of {@link MobileMoreMenu}. */
export interface MobileMoreMenuProps {
  items: readonly MobileMoreItem[]
}

/** Overflow button and popover; only visible below `sm`. */
export function MobileMoreMenu({ items }: Readonly<MobileMoreMenuProps>) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="relative sm:hidden">
      <button
        type="button"
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={ICON_BUTTON}
        onClick={() => setIsOpen((open) => !open)}
      >
        <IconDots aria-hidden="true" className="size-5" />
      </button>
      {isOpen ? (
        <div
          role="menu"
          tabIndex={-1}
          data-manga-more-menu
          onKeyDown={(event) => event.key === 'Escape' && setIsOpen(false)}
          className="bg-surface-overlay shadow-lift rounded-editorial absolute top-full right-0 z-20 flex min-w-44 flex-col border-2 border-neutral-500 p-1.5"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="focus-visible:outline-focus rounded-editorial cursor-pointer px-2.5 py-2.5 text-left text-sm text-neutral-200 hover:bg-white/10 focus-visible:outline-2"
              onClick={() => {
                setIsOpen(false)
                item.onSelect()
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
