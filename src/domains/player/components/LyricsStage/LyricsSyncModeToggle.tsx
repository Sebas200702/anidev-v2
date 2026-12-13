/**
 * LyricsSyncModeToggle — "Word sync / Line only" segmented control.
 *
 * @module domains/player/components/LyricsStage/LyricsSyncModeToggle
 * @remarks
 * Word timing comes from speech recognition and can be coarse; `auto` keeps
 * word sync only on lines whose timing scored well, `line` never fills words.
 */

/** Props of {@link LyricsSyncModeToggle}. */
export interface LyricsSyncModeToggleProps {
  sync: 'auto' | 'line'
  onChange: (sync: 'auto' | 'line') => void
}

const OPTIONS = [
  ['auto', 'Word sync', 'Fill words where the timing is reliable'],
  ['line', 'Line only', 'Highlight whole lines only'],
] as const

const BUTTON =
  'font-label focus-visible:outline-focus h-8 cursor-pointer px-2.5 text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:text-neutral-50 focus-visible:outline-2 aria-pressed:bg-editorial-accent/15 aria-pressed:text-editorial-ink'

/** Two-state segmented control. */
export function LyricsSyncModeToggle({
  sync,
  onChange,
}: Readonly<LyricsSyncModeToggleProps>) {
  return (
    <fieldset className="border-border-strong rounded-editorial m-0 flex min-w-0 border p-0">
      <legend className="sr-only">Lyrics highlight</legend>
      {OPTIONS.map(([value, label, hint]) => (
        <button
          key={value}
          type="button"
          aria-pressed={sync === value}
          title={hint}
          onClick={() => onChange(value)}
          className={BUTTON}
        >
          {label}
        </button>
      ))}
    </fieldset>
  )
}
