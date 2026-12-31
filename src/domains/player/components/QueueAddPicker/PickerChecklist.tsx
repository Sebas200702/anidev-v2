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
import { clientText } from '@shared/i18n/translate/client'
import type { PickerEntry } from '@player/utils/queue-add'
import { IconCheck } from '@tabler/icons-react'
import { countNoun } from '@player/utils/media-noun'
import { isShiftHeld, trackShiftKey } from './shift-key'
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
  'font-label focus-visible:outline-focus cursor-pointer rounded-editorial px-2 py-1 text-11 tracking-[0.14em] text-brand-300 uppercase hover:bg-veil/5 focus-visible:outline-2'

export function PickerChecklist({
  noun,
  entries,
  selected,
  onToggle,
  onSelectAll,
  onClear,
  onAdd,
}: Readonly<PickerChecklistProps>) {
  trackShiftKey()
  const count = selected.size
  return (
    <>
      <div className="border-border flex items-center justify-between border-b px-4 py-2">
        <p className="font-label text-11 tracking-[0.14em] text-neutral-400 uppercase">
          {clientText('{count} of {total} chosen', {
            count,
            total: entries.length,
          })}
        </p>
        <div className="flex gap-1">
          <button type="button" onClick={onSelectAll} className={textButton}>
            {clientText('Select all')}
          </button>
          <button type="button" onClick={onClear} className={textButton}>
            {clientText('Clear')}
          </button>
        </div>
      </div>
      <ul
        aria-label={clientText('{noun} to add', {
          noun: clientText(noun === 'episode' ? 'Episodes' : 'Chapters'),
        })}
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-2"
      >
        {entries.map((entry) => {
          const isOn = selected.has(entry.key)
          return (
            <li key={entry.key}>
              <label
                className={`rounded-editorial flex cursor-pointer items-center gap-3 border px-3 py-2 transition-colors select-none ${isOn ? 'border-brand-700 bg-brand-950' : 'hover:bg-veil/5 border-transparent'}`}
              >
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={() => {}}
                  onClick={(event) =>
                    // A click forwarded from the label drops `shiftKey`, so
                    // the held Shift key is read from the keyboard too.
                    onToggle(entry.key, event.shiftKey || isShiftHeld())
                  }
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`peer-focus-visible:outline-focus rounded-editorial grid size-[18px] shrink-0 place-items-center border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${isOn ? 'border-brand-300 bg-brand-300 text-surface' : 'border-neutral-500'}`}
                >
                  {isOn ? (
                    <IconCheck className="size-3" strokeWidth={3} />
                  ) : null}
                </span>
                <span className="font-label text-11 text-brand-300 w-16 shrink-0 tracking-[0.12em]">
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
            ? clientText('Choose {noun} to add', {
                noun: clientText(`${noun}s`),
              })
            : clientText('Add {count}', { count: countNoun(count, noun) })}
        </button>
      </div>
    </>
  )
}
