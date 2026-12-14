/**
 * PickerChecklist — choose episodes or chapters one by one, presentational.
 *
 * @module domains/player/components/QueueAddPicker/PickerChecklist
 * @remarks
 * Native checkboxes (so keyboard and screen readers get a real checklist)
 * drawn as the settings aside's square indicator: filled brand with a check
 * when chosen, the row on brand-950. Shift-click picks a range. The list
 * scrolls; "Select all / Clear" and the add button stay in view.
 */
import type { PickerEntry } from '@player/utils/queue-add'
import { IconCheck } from '@tabler/icons-react'
import type { PickerNoun } from './types'

/** Props of {@link PickerChecklist}. */
export interface PickerChecklistProps {
  noun: PickerNoun
  entries: readonly PickerEntry[]
  selected: ReadonlySet<string>
  /** `isRange` when shift was held. */
  onToggle: (key: string, isRange: boolean) => void
  onSelectAll: () => void
  onClear: () => void
  onAdd: () => void
}

const textButton =
  'font-label focus-visible:outline-focus cursor-pointer rounded-editorial px-2 py-1 text-[11px] tracking-[0.14em] text-brand-300 uppercase hover:bg-white/5 focus-visible:outline-2'

export function PickerChecklist({
  noun,
  entries,
  selected,
  onToggle,
  onSelectAll,
  onClear,
  onAdd,
}: Readonly<PickerChecklistProps>) {
  const count = selected.size
  return (
    <>
      <div className="border-border flex items-center justify-between border-b px-4 py-2">
        <p className="font-label text-[11px] tracking-[0.14em] text-neutral-400 uppercase">
          {count} of {entries.length} chosen
        </p>
        <div className="flex gap-1">
          <button type="button" onClick={onSelectAll} className={textButton}>
            Select all
          </button>
          <button type="button" onClick={onClear} className={textButton}>
            Clear
          </button>
        </div>
      </div>
      <ul
        aria-label={`${noun === 'episode' ? 'Episodes' : 'Chapters'} to add`}
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-2"
      >
        {entries.map((entry) => {
          const isOn = selected.has(entry.key)
          return (
            <li key={entry.key}>
              {/* biome-ignore lint/a11y/useKeyWithClickEvents: the label takes pointer clicks itself (a forwarded click loses shift); the checkbox inside still answers Space */}
              <label
                onClick={(event) => {
                  if (event.target instanceof HTMLInputElement) return
                  event.preventDefault()
                  onToggle(entry.key, event.shiftKey)
                }}
                className={`flex cursor-pointer items-center select-none gap-3 rounded-editorial border px-3 py-2 transition-colors ${isOn ? 'border-brand-700 bg-brand-950' : 'border-transparent hover:bg-white/5'}`}
              >
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={() => {}}
                  onClick={(event) => onToggle(entry.key, event.shiftKey)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`peer-focus-visible:outline-focus grid size-[18px] shrink-0 place-items-center rounded-editorial border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${isOn ? 'border-brand-300 bg-brand-300 text-surface' : 'border-neutral-500'}`}
                >
                  {isOn ? (
                    <IconCheck className="size-3" strokeWidth={3} />
                  ) : null}
                </span>
                <span className="font-label w-16 shrink-0 text-[11px] tracking-[0.12em] text-brand-300">
                  {entry.label}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate text-sm ${isOn ? 'text-neutral-50' : 'text-neutral-200'}`}
                >
                  {entry.title}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      <div className="border-border border-t p-3">
        <button
          type="button"
          disabled={count === 0}
          onClick={onAdd}
          className="button-primary w-full"
        >
          {count === 0
            ? `Choose ${noun}s to add`
            : `Add ${count} ${noun}${count === 1 ? '' : 's'}`}
        </button>
      </div>
    </>
  )
}
