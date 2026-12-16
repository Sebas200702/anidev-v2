/**
 * SettingsSwitch — a yes / no setting (FIG C): 36×20, square knob.
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsSwitch
 */

export interface SettingsSwitchProps {
  label: string
  hint?: string
  isOn: boolean
  onToggle: () => void
  isDisabled?: boolean
}

export function SettingsSwitch({
  label,
  hint,
  isOn,
  onToggle,
  isDisabled = false,
}: Readonly<SettingsSwitchProps>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      disabled={isDisabled}
      onClick={onToggle}
      className="focus-visible:outline-focus flex w-full cursor-pointer items-start gap-3 rounded-editorial px-2 py-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[13px] text-neutral-50">{label}</span>
        {hint ? (
          <span className="text-[11px] leading-snug text-neutral-400">
            {hint}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-editorial border ${isOn ? 'border-brand-300 bg-brand-600' : 'border-neutral-500'}`}
      >
        <span
          className={`absolute top-0.5 size-3.5 rounded-[2px] transition-[left] motion-reduce:transition-none ${isOn ? 'left-[18px] bg-neutral-50' : 'left-0.5 bg-neutral-400'}`}
        />
      </span>
    </button>
  )
}
