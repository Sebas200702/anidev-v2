/**
 * SettingsRow — a section row of the settings aside root (FIG A).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsRow
 * @remarks Icon 18 in a 36 box, the label, the chosen value and a chevron.
 * The value is always shown so the root reads without entering; it turns
 * accent while something is on (enhance, sleep timer). `isDashed` marks an
 * advanced row (video server).
 */
import { IconChevronRight, type Icon } from '@tabler/icons-react'

export interface SettingsRowProps {
  icon: Icon
  label: string
  value: string
  onOpen: () => void
  isActive?: boolean
  isDashed?: boolean
}

export function SettingsRow({
  icon: RowIcon,
  label,
  value,
  onOpen,
  isActive = false,
  isDashed = false,
}: Readonly<SettingsRowProps>) {
  const tone = isActive ? 'text-editorial-ink' : 'text-neutral-400'
  return (
    <button
      type="button"
      onClick={onOpen}
      className="focus-visible:outline-focus flex w-full cursor-pointer items-center gap-3 rounded-editorial p-1.5 text-left hover:bg-white/5 focus-visible:outline-2"
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-editorial border ${isDashed ? 'border-dashed' : ''} ${isActive ? 'border-editorial-ink text-editorial-ink' : 'border-border-strong text-neutral-300'}`}
      >
        <RowIcon
          aria-hidden="true"
          className="size-[18px]"
          strokeWidth={1.75}
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-neutral-100">{label}</span>
        <span className={`truncate text-xs ${tone}`}>{value}</span>
      </span>
      <IconChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 text-neutral-500"
      />
    </button>
  )
}
