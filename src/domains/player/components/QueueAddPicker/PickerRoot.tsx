/**
 * PickerRoot — the three ways to add an anime or manga, presentational.
 *
 * @module domains/player/components/QueueAddPicker/PickerRoot
 * @remarks
 * Built from the settings aside's `SettingsOption` action rows: all
 * episodes / chapters, the unwatched ones (shown but locked until there is
 * a local watch history, the hint says so) and a chosen few.
 */
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import { IconEyeOff, IconListCheck, IconPlaylistAdd } from '@tabler/icons-react'
import type { PickerNoun, PickerStatus } from './types'

/** Props of {@link PickerRoot}. */
export interface PickerRootProps {
  noun: PickerNoun
  status: PickerStatus
  /** Rows loaded (at most the add limit). */
  count: number
  /** Episodes or chapters the series has. */
  total: number
  onAll: () => void
  onChoose: () => void
}

const allHint = (
  status: PickerStatus,
  noun: PickerNoun,
  count: number,
  total: number
): string => {
  if (status === 'loading') return `Loading ${noun}s…`
  if (status === 'error') return `Could not load the ${noun}s. Try again later.`
  if (count === 0) return `No ${noun}s available yet`
  if (total > count) return `The first ${count} of ${total} ${noun}s`
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

export function PickerRoot({
  noun,
  status,
  count,
  total,
  onAll,
  onChoose,
}: Readonly<PickerRootProps>) {
  const isReady = status === 'ready' && count > 0
  const label = noun === 'episode' ? 'episodes' : 'chapters'
  return (
    <div className="flex flex-col gap-1 p-3">
      <SettingsOption
        icon={IconPlaylistAdd}
        label={`All ${label}`}
        hint={allHint(status, noun, count, total)}
        isDisabled={!isReady}
        onPick={onAll}
      />
      <SettingsOption
        icon={IconEyeOff}
        label={noun === 'episode' ? 'Unwatched episodes' : 'Unread chapters'}
        hint={`Coming later: there is no ${noun === 'episode' ? 'watch' : 'reading'} history on this device yet`}
        isDisabled
        onPick={() => {}}
      />
      <SettingsOption
        icon={IconListCheck}
        label={`Specific ${label}`}
        hint="Choose which ones · shift-click picks a range"
        isDisabled={!isReady}
        onPick={onChoose}
      />
    </div>
  )
}
