/**
 * SettingsRow — a section row of the settings aside root (FIG A).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsRow
 * @remarks One line: a bare icon, the label, what is chosen on the right and
 * a chevron. The value is always shown so the root reads without entering;
 * it turns accent while something is on (enhance, sleep timer). `isDashed`
 * marks an advanced row (video server) with a quieter icon.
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

const rowIconTone = (isActive: boolean, isDashed: boolean) => {
  if (isActive) return 'text-editorial-ink'
  return isDashed ? 'text-neutral-500' : 'text-neutral-300'
}

export function SettingsRow({
  icon: RowIcon,
  label,
  value,
  onOpen,
  isActive = false,
  isDashed = false,
}: Readonly<SettingsRowProps>) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group/row focus-visible:outline-focus flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-editorial px-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 pointer-coarse:h-11"
    >
      <RowIcon
        aria-hidden="true"
        className={`size-[18px] shrink-0 ${rowIconTone(isActive, isDashed)}`}
        strokeWidth={1.75}
      />
      <span className="shrink-0 text-[13px] text-neutral-50">{label}</span>
      <span
        className={`font-label min-w-0 flex-1 truncate text-right text-[11px] tracking-[0.04em] ${isActive ? 'text-editorial-ink' : 'text-neutral-400'}`}
      >
        {value}
      </span>
      <IconChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 text-neutral-500 group-hover/row:text-neutral-200"
      />
    </button>
  )
}
