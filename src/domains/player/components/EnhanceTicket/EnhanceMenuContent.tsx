/**
 * EnhanceMenuContent — rows of the MEJORA menu.
 *
 * @module domains/player/components/EnhanceTicket/EnhanceMenuContent
 * @remarks
 * Presentational. No, the quick presets, the filters, a one-line hint for
 * low-resolution sources and the link to the image settings. Disabled rows
 * say why in plain words.
 */
import { MENU_HEADING_CLASS, MenuItem } from '@player/components/TicketMenu'
import type { UpscalerId } from '@player/filters/types'
import type {
  EnhanceChoice,
  EnhanceMenuModel,
} from '@player/utils/enhance-menu'
import { IconChevronRight } from '@tabler/icons-react'

/** Props of {@link EnhanceMenuContent}. */
export interface EnhanceMenuContentProps {
  menu: EnhanceMenuModel
  /** Why the original page is shown, when it is. */
  notice?: string | null
  onChoose: (choice: EnhanceChoice) => void
  onOpenSettings: () => void
}

/** Menu rows. */
export function EnhanceMenuContent({
  menu,
  notice,
  onChoose,
  onOpenSettings,
}: Readonly<EnhanceMenuContentProps>) {
  return (
    <>
      <MenuItem
        isChecked={menu.offChecked}
        onSelect={() => onChoose({ kind: 'off' })}
      >
        Off
      </MenuItem>
      <p className={MENU_HEADING_CLASS}>Quick preset</p>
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
      <p className={MENU_HEADING_CLASS}>Filter</p>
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
      {notice ? (
        <output className="block text-warning px-3 py-1.5 text-[11px]">
          {notice}
        </output>
      ) : null}
      {menu.hint ? (
        <p className="px-3 py-1.5 text-[11px] text-neutral-400">{menu.hint}</p>
      ) : null}
      <button
        type="button"
        role="menuitem"
        onClick={onOpenSettings}
        className="font-label focus-visible:outline-focus flex w-full cursor-pointer items-center justify-between border-t border-neutral-700 px-3 py-2 text-left text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        Image settings
        <IconChevronRight aria-hidden="true" className="size-3.5" />
      </button>
    </>
  )
}
