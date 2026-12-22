/**
 * PartySwitch — an on/off control.
 *
 * @module domains/party/components/PartySwitch/PartySwitch
 */
export interface PartySwitchProps {
  label: string
  isOn: boolean
  isDisabled?: boolean
  onChange: (isOn: boolean) => void
}

export function PartySwitch({
  label,
  isOn,
  isDisabled = false,
  onChange,
}: Readonly<PartySwitchProps>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      disabled={isDisabled}
      onClick={() => onChange(!isOn)}
      className="focus-visible:outline-focus border-border-strong aria-checked:bg-editorial-accent aria-checked:border-brand-400 tap-target rounded-editorial relative h-6 w-11 shrink-0 cursor-pointer border-2 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={`rounded-editorial absolute top-1/2 size-3.5 -translate-y-1/2 transition-[left] motion-reduce:transition-none ${isOn ? 'left-[23px] bg-neutral-50' : 'bg-on-surface-subtle left-[3px]'}`}
      />
    </button>
  )
}
