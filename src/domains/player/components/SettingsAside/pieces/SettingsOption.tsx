/**
 * SettingsOption — one choice of a detail view (FIG B).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsOption
 * @remarks A flat line: the chosen one carries a check and the brand tone,
 * the others keep the slot empty; a lock when disabled — it stays visible
 * and its hint says why. `code` is the short chip (JA, ES).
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
        className="size-4 shrink-0 text-neutral-500"
      />
    )
  return (
    <span
      aria-hidden="true"
      className="text-brand-300 grid size-4 shrink-0 place-items-center"
    >
      {isOn ? <IconCheck className="size-4" strokeWidth={2.5} /> : null}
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
      className={`focus-visible:outline-focus flex w-full cursor-pointer items-center min-h-10 gap-2.5 rounded-editorial px-2 py-1.5 text-left transition-colors focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11 ${isOn ? 'bg-brand-300/10' : 'hover:bg-white/5'}`}
    >
      {isAction ? (
        <ActionIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-brand-300"
          strokeWidth={1.75}
        />
      ) : (
        <Indicator isOn={isOn} isDisabled={isDisabled} />
      )}
      {code ? (
        <span
          className={`font-label grid h-5 min-w-7 place-items-center rounded-editorial border px-1 text-[10px] tracking-[0.12em] ${isOn ? 'border-brand-300 text-brand-300' : 'border-neutral-600 text-neutral-400'}`}
        >
          {code}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={`text-[13px] ${isOn ? 'text-brand-300' : 'text-neutral-50'}`}
        >
          {label}
        </span>
        {hint ? (
          <span className="text-[11px] leading-snug text-neutral-400">
            {hint}
          </span>
        ) : null}
      </span>
    </button>
  )
}
