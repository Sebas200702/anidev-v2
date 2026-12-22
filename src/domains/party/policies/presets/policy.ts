/**
 * Quick setups of what listeners may do.
 *
 * @module domains/party/policies/presets/policy
 */
import {
  DEFAULT_ROLE_PERMISSIONS,
  PARTY_PERMISSIONS,
  levelsOf,
} from '@party/constants'
import type { PartyPermissionLevels } from '@party/types'

export type ListenerPresetId = 'watch' | 'ask' | 'bring' | 'open'

export interface ListenerPreset {
  id: ListenerPresetId
  title: string
  hint: string
  levels: PartyPermissionLevels
}

export const LISTENER_PRESETS: readonly ListenerPreset[] = [
  {
    id: 'watch',
    title: 'Just watch',
    hint: 'Only you and your DJs touch anything.',
    levels: levelsOf('block'),
  },
  {
    id: 'ask',
    title: 'Ask first',
    hint: 'Anything goes, once someone says yes.',
    levels: levelsOf('ask'),
  },
  {
    id: 'bring',
    title: 'Bring something',
    hint: 'Everyone adds. They ask to pause or skip.',
    levels: DEFAULT_ROLE_PERMISSIONS.listener,
  },
  {
    id: 'open',
    title: 'Open floor',
    hint: 'Everyone controls everything.',
    levels: levelsOf('allow'),
  },
]

/** The setup these levels are, if they are one. */
export const matchPreset = (
  levels: PartyPermissionLevels
): ListenerPresetId | undefined =>
  LISTENER_PRESETS.find((preset) =>
    PARTY_PERMISSIONS.every((name) => preset.levels[name] === levels[name])
  )?.id
