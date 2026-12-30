/**
 * QueueAddPicker — asks which episodes or chapters of an anime or manga to
 * queue.
 *
 * @module domains/player/components/QueueAddPicker/QueueAddPicker
 * @remarks
 * Container: loads the list, keeps the view (root or checklist) and the
 * selection, and queues through `addToQueue`. "All" adds at once; the
 * checklist adds the chosen rows in list order. Either way the picker closes
 * and the toast says what was added.
 */
import { clientText } from '@shared/i18n/translate/client'
import type {
  AnimeQueueAdd,
  MangaQueueAdd,
} from '@components/queue-add-button/request'
import { addWithFeedback } from '@player/commands/add-with-feedback'
import { toggleSelection } from '@player/utils/queue-add'
import { useRef, useState } from 'react'
import { PickerChecklist } from './PickerChecklist'
import { PickerFrame } from './PickerFrame'
import { PickerRoot } from './PickerRoot'
import { usePickerEntries } from './use-picker-entries'

/** Props of {@link QueueAddPicker}. */
export interface QueueAddPickerProps {
  request: AnimeQueueAdd | MangaQueueAdd
  onClose: () => void
}

export function QueueAddPicker({
  request,
  onClose,
}: Readonly<QueueAddPickerProps>) {
  const noun = request.kind === 'anime' ? 'episode' : 'chapter'
  const list = usePickerEntries(request)
  const [isChoosing, setIsChoosing] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const anchor = useRef<string | undefined>(undefined)
  const keys = list.entries.map((entry) => entry.key)
  const add = (entries: typeof list.entries) => {
    addWithFeedback(entries.map((entry) => entry.item))
    onClose()
  }
  return (
    <PickerFrame
      kicker={
        isChoosing
          ? clientText('Choose {noun}', { noun: clientText(`${noun}s`) })
          : clientText('Add to queue')
      }
      title={request.title}
      onClose={onClose}
      onBack={isChoosing ? () => setIsChoosing(false) : undefined}
      view={isChoosing ? 'choose' : 'root'}
    >
      {isChoosing ? (
        <PickerChecklist
          noun={noun}
          entries={list.entries}
          selected={selected}
          onToggle={(key, isRange) => {
            // Read the anchor now: the updater runs after it moves.
            const from = isRange ? anchor.current : undefined
            setSelected((current) => toggleSelection(current, keys, key, from))
            anchor.current = key
          }}
          onSelectAll={() => setSelected(new Set(keys))}
          onClear={() => setSelected(new Set())}
          onAdd={() =>
            add(list.entries.filter((entry) => selected.has(entry.key)))
          }
        />
      ) : (
        <PickerRoot
          noun={noun}
          status={list.status}
          count={list.entries.length}
          total={list.total}
          onAll={() => add(list.entries)}
          onChoose={() => setIsChoosing(true)}
        />
      )}
    </PickerFrame>
  )
}
