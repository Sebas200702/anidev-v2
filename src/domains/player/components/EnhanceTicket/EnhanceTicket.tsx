/**
 * EnhanceTicket — the MEJORA ticket and its menu (shared-patterns FIG. 27).
 *
 * @module domains/player/components/EnhanceTicket/EnhanceTicket
 * @remarks
 * Presentational. `MEJORA · NO` while off, the filter name with a `brand-300`
 * outline while on. The menu lists No, the quick presets, the filters, a
 * one-line hint for low-resolution sources and the link to the image
 * settings. Disabled rows say why in plain words.
 */
import {
  MENU_HEADING_CLASS,
  MenuItem,
  TicketMenu,
} from '@player/components/TicketMenu'
import type { UpscalerId } from '@player/filters/types'
import type {
  EnhanceChoice,
  EnhanceMenuModel,
} from '@player/utils/enhance-menu'
import { IconChevronRight, IconSparkles } from '@tabler/icons-react'

/** Props of {@link EnhanceTicket}. */
export interface EnhanceTicketProps {
  value: string
  /** The canvas is on screen. */
  isActive: boolean
  menu: EnhanceMenuModel
  onChoose: (choice: EnhanceChoice) => void
  onOpenSettings: () => void
  /** Menu direction; fullscreen opens upward. */
  placement?: 'bottom' | 'top'
}

/** Ticket plus dropdown. */
export function EnhanceTicket({
  value,
  isActive,
  menu,
  onChoose,
  onOpenSettings,
  placement,
}: EnhanceTicketProps) {
  return (
    <TicketMenu
      icon={<IconSparkles className="size-4" strokeWidth={1.75} />}
      label="Mejora"
      value={value}
      menuLabel="Mejora de imagen"
      isHighlighted={isActive}
      placement={placement}
    >
      <MenuItem
        isChecked={menu.offChecked}
        onSelect={() => onChoose({ kind: 'off' })}
      >
        No
      </MenuItem>
      <p className={MENU_HEADING_CLASS}>Ajuste rápido</p>
      {menu.presets.map((row) => (
        <MenuItem
          key={row.id}
          isChecked={row.isChecked}
          isDisabled={row.isDisabled}
          reason={row.reason}
          onSelect={() => onChoose({ kind: 'preset', preset: row.id })}
        >
          {row.label}
        </MenuItem>
      ))}
      <p className={MENU_HEADING_CLASS}>Filtro</p>
      {menu.filters.map((row) => (
        <MenuItem
          key={row.id}
          isChecked={row.isChecked}
          isDisabled={row.isDisabled}
          reason={row.reason}
          onSelect={() =>
            onChoose({ kind: 'filter', upscaler: row.id as UpscalerId })
          }
        >
          {row.label}
        </MenuItem>
      ))}
      {menu.hint ? (
        <p className="px-3 py-1.5 text-[11px] text-neutral-400">{menu.hint}</p>
      ) : null}
      <button
        type="button"
        role="menuitem"
        onClick={onOpenSettings}
        className="font-label focus-visible:outline-focus flex w-full cursor-pointer items-center justify-between border-t border-neutral-700 px-3 py-2 text-left text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        Ajustes de imagen
        <IconChevronRight aria-hidden="true" className="size-3.5" />
      </button>
    </TicketMenu>
  )
}
