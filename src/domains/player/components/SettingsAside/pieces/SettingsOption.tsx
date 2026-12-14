/**
 * SettingsOption — one choice of a detail view (FIG B).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsOption
 * @remarks A square indicator leads every choice: filled with a check when
 * chosen (brand-950 row, brand-700 border), a lock when disabled — it stays
 * visible and its hint says why. `code` is the short chip (JA, ES).
 * Without `isChosen` it is a one-off action (mark A, start a timer), not a
 * radio.
 */
import {
  IconArrowRight,
  IconCheck,
  IconLock,
  type Icon,
} from '@tabler/icons-react'

export interface SettingsOptionProps {
  label: string
  hint?: string
  code?: string
  /** Leading icon of an action (no chosen state); defaults to an arrow. */
  icon?: Icon
  isChosen?: boolean
  isDisabled?: boolean
  onPick: () => void
}

function Indicator({
  isOn,
  isDisabled,
}: Readonly<{ isOn: boolean; isDisabled: boolean }>) {
  if (isDisabled && !isOn)
    return (
      <IconLock
        aria-hidden="true"
        className="size-[18px] shrink-0 text-neutral-500"
      />
    )
  return (
    <span
      aria-hidden="true"
      className={`grid size-[18px] shrink-0 place-items-center rounded-editorial border ${isOn ? 'border-brand-300 bg-brand-300 text-surface' : 'border-neutral-500'}`}
    >
      {isOn ? <IconCheck className="size-3" strokeWidth={3} /> : null}
    </span>
  )
}

export function SettingsOption({
  label,
  hint,
  code,
  icon: ActionIcon = IconArrowRight,
  isChosen,
  isDisabled = false,
  onPick,
}: Readonly<SettingsOptionProps>) {
  const isOn = isChosen === true
  const isAction = isChosen === undefined
  return (
    <button
      type="button"
      {...(isAction
        ? {}
        : { role: 'radio' as const, 'aria-checked': isChosen })}
      disabled={isDisabled}
      onClick={onPick}
      className={`focus-visible:outline-focus flex w-full cursor-pointer items-center gap-3 rounded-editorial border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 ${isOn ? 'border-brand-700 bg-brand-950' : 'border-transparent hover:border-border-strong hover:bg-white/5'}`}
    >
      {isAction ? (
        <ActionIcon
          aria-hidden="true"
          className="size-[18px] shrink-0 text-brand-300"
          strokeWidth={1.75}
        />
      ) : (
        <Indicator isOn={isOn} isDisabled={isDisabled} />
      )}
      {code ? (
        <span
          className={`font-label grid h-6 min-w-8 place-items-center rounded-editorial border px-1 text-[10px] tracking-[0.12em] ${isOn ? 'border-brand-300 text-brand-300' : 'border-neutral-600 text-neutral-400'}`}
        >
          {code}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={`text-sm font-semibold ${isOn ? 'text-brand-300' : 'text-neutral-100'}`}
        >
          {label}
        </span>
        {hint ? <span className="text-xs text-neutral-400">{hint}</span> : null}
      </span>
    </button>
  )
}
