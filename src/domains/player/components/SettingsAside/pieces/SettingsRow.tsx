/**
 * SettingsRow — a section row of the settings aside root (FIG A).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsRow
 * @remarks Icon 20 in a 40 tile, the label, the chosen value in the brand
 * tone and a chevron.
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
  const tile = isActive
    ? 'border-editorial-ink bg-brand-950 text-editorial-ink'
    : 'border-border-strong bg-surface text-neutral-200 group-hover/row:border-neutral-300 group-hover/row:text-neutral-50'
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group/row focus-visible:outline-focus flex w-full cursor-pointer items-center gap-3.5 px-3 py-3 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-editorial border transition-colors ${isDashed ? 'border-dashed' : ''} ${tile}`}
      >
        <RowIcon aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm font-semibold text-neutral-50">{label}</span>
        <span
          className={`font-label truncate text-[11px] tracking-[0.12em] uppercase ${isActive ? 'text-editorial-ink' : 'text-brand-300'}`}
        >
          {value}
        </span>
      </span>
      <IconChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-neutral-500 transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-neutral-200 motion-reduce:transition-none"
      />
    </button>
  )
}
