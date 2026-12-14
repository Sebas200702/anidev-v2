/**
 * SettingsOption — one choice of a detail view (FIG B).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsOption
 * @remarks Chosen: brand-950 fill, brand-700 border and a check. Disabled
 * stays visible and its hint says why. `code` is the short chip (JA, ES).
 */
import { IconCheck } from '@tabler/icons-react'

export interface SettingsOptionProps {
  label: string
  hint?: string
  code?: string
  isChosen?: boolean
  isDisabled?: boolean
  onPick: () => void
}

export function SettingsOption({
  label,
  hint,
  code,
  isChosen = false,
  isDisabled = false,
  onPick,
}: Readonly<SettingsOptionProps>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a full-width option row with hint and chip; a native radio cannot hold that layout
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      disabled={isDisabled}
      onClick={onPick}
      className={`focus-visible:outline-focus flex w-full cursor-pointer items-center gap-3 rounded-editorial border p-2 text-left focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 ${isChosen ? 'border-brand-700 bg-brand-950' : 'border-transparent hover:bg-white/5'}`}
    >
      {code ? (
        <span
          className={`font-label grid h-6 min-w-8 place-items-center rounded-editorial border px-1 text-[10px] tracking-[0.12em] ${isChosen ? 'border-brand-300 text-brand-300' : 'border-neutral-600 text-neutral-400'}`}
        >
          {code}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className={`text-sm ${isChosen ? 'text-brand-300' : 'text-neutral-200'}`}
        >
          {label}
        </span>
        {hint ? <span className="text-xs text-neutral-400">{hint}</span> : null}
      </span>
      {isChosen ? (
        <IconCheck
          aria-hidden="true"
          className="size-4 shrink-0 text-brand-300"
        />
      ) : null}
    </button>
  )
}
