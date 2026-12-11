/**
 * Control-bar menus: the shared popup shell and the radio-list menu.
 *
 * @module anime/components/videojs-episode-player/options-menu
 * @remarks
 * Built on Video.js `Menu` primitives so focus, keyboard navigation and
 * popover placement stay accessible. The language menu reuses
 * {@link OptionsMenuShell}.
 */
import { Menu, type useQualityOptions } from '@videojs/react'
import type { ReactNode } from 'react'

export const iconButton =
  'flex size-11 items-center justify-center rounded-[2px] text-neutral-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-brand-300 disabled:opacity-40'

export const menuItemClass =
  'flex cursor-pointer items-center px-4 py-2 text-neutral-300 focus-visible:outline-2 focus-visible:outline-brand-300 data-[checked]:text-neutral-50 data-[highlighted]:bg-white/10'

interface OptionsMenuShellProps {
  label: string
  selectedLabel: string
  disabled?: boolean
  children: ReactNode
}

/** Trigger button plus popup; the caller supplies the menu content. */
export const OptionsMenuShell = ({
  label,
  selectedLabel,
  disabled,
  children,
}: OptionsMenuShellProps) => (
  <Menu.Root side="top" align="end">
    <Menu.Trigger
      render={
        <button
          type="button"
          className={`${iconButton} w-auto gap-2 px-3 font-label text-[11px] uppercase tracking-[0.14em]`}
        />
      }
      disabled={disabled}
    >
      <span className="text-neutral-400">{label}</span>
      {selectedLabel}
    </Menu.Trigger>
    <Menu.Popup className="max-h-[60vh] min-w-44 overflow-y-auto rounded-[2px] border border-neutral-700 bg-neutral-950/95 py-2 text-sm">
      <Menu.Content>{children}</Menu.Content>
    </Menu.Popup>
  </Menu.Root>
)

interface OptionsMenuProps {
  label: string
  options: ReturnType<typeof useQualityOptions>
}

export const OptionsMenu = ({ label, options }: OptionsMenuProps) => {
  if (!options || options.hidden) return null
  return (
    <OptionsMenuShell
      label={label}
      selectedLabel={options.selectedLabel}
      disabled={options.disabled}
    >
      <Menu.RadioGroup
        value={options.value}
        onValueChange={options.setValue}
        aria-label={label}
      >
        {options.options.map((option) => (
          <Menu.RadioItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className={menuItemClass}
          >
            {option.label}
          </Menu.RadioItem>
        ))}
      </Menu.RadioGroup>
    </OptionsMenuShell>
  )
}
