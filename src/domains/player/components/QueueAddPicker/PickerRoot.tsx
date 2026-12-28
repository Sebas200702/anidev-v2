/**
 * PickerRoot — the three ways to add an anime or manga, presentational.
 *
 * @module domains/player/components/QueueAddPicker/PickerRoot
 * @remarks
 * Built from the settings aside's `SettingsOption` action rows: all
 * episodes / chapters, the unwatched ones (shown but locked until there is
 * a local watch history, the hint says so) and a chosen few.
 */
import { countNoun } from '@player/utils/media-noun'
import { clientText } from '@shared/i18n/translate/client'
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
  const many = clientText(`${noun}s`)
  if (status === 'loading') return clientText('Loading {noun}…', { noun: many })
  if (status === 'error')
    return clientText('Could not load the {noun}. Try again later.', {
      noun: many,
    })
  if (count === 0) return clientText('No {noun} available yet', { noun: many })
  if (total > count)
    return clientText('The first {shown} of {total} {noun}', {
      shown: count,
      total,
      noun: many,
    })
  return countNoun(count, noun)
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
  const label = clientText(noun === 'episode' ? 'episodes' : 'chapters')
  return (
    <div className="flex flex-col gap-1 p-3">
      <SettingsOption
        icon={IconPlaylistAdd}
        label={clientText('All {noun}', { noun: label })}
        hint={allHint(status, noun, count, total)}
        isDisabled={!isReady}
        onPick={onAll}
      />
      <SettingsOption
        icon={IconEyeOff}
        label={
          noun === 'episode'
            ? clientText('Unwatched episodes')
            : clientText('Unread chapters')
        }
        hint={clientText(
          'Coming later: there is no {noun} history on this device yet',
          { noun: clientText(noun === 'episode' ? 'watching' : 'reading') }
        )}
        isDisabled
        onPick={() => {}}
      />
      <SettingsOption
        icon={IconListCheck}
        label={clientText('Specific {noun}', { noun: label })}
        hint={clientText('Choose which ones · shift-click picks a range')}
        isDisabled={!isReady}
        onPick={onChoose}
      />
    </div>
  )
}
