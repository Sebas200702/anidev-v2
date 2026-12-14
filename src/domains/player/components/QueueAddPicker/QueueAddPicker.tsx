/**
 * QueueAddPicker — asks which episodes or chapters of an anime or manga to
 * queue.
 *
 * @module domains/player/components/QueueAddPicker/QueueAddPicker
 * @remarks
 * Container: loads the list, keeps the view (root or checklist) and the
 * selection, and queues through `addToQueue`. "All" adds at once; the
 * checklist adds the chosen rows in list order. `onDone` receives the toast
 * line.
 */
import type {
  AnimeQueueAdd,
  MangaQueueAdd,
} from '@components/queue-add-button/request'
import { addToQueue } from '@player/commands/add-to-queue'
import { toggleSelection } from '@player/utils/queue-add'
import { useRef, useState } from 'react'
import { formatAddedMessage } from './direct-add'
import { PickerChecklist } from './PickerChecklist'
import { PickerFrame } from './PickerFrame'
import { PickerRoot } from './PickerRoot'
import { usePickerEntries } from './use-picker-entries'

/** Props of {@link QueueAddPicker}. */
export interface QueueAddPickerProps {
  request: AnimeQueueAdd | MangaQueueAdd
  onClose: () => void
  /** Called with the toast line after adding. */
  onDone: (message: string) => void
}

export function QueueAddPicker({
  request,
  onClose,
  onDone,
}: Readonly<QueueAddPickerProps>) {
  const noun = request.kind === 'anime' ? 'episode' : 'chapter'
  const list = usePickerEntries(request)
  const [isChoosing, setIsChoosing] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const anchor = useRef<string | undefined>(undefined)
  const keys = list.entries.map((entry) => entry.key)
  const add = (entries: typeof list.entries) => {
    const count = addToQueue(entries.map((entry) => entry.item))
    onDone(formatAddedMessage(count, noun))
  }
  return (
    <PickerFrame
      kicker={isChoosing ? `Choose ${noun}s` : 'Add to queue'}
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
            setSelected((current) =>
              toggleSelection(
                current,
                keys,
                key,
                isRange ? anchor.current : undefined
              )
            )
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
