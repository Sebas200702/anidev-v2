/**
 * The drawing of each level.
 *
 * @module domains/party/components/LevelPicker/icons
 */
import type { PartyPermissionLevel } from '@party/types'
import { IconBan, IconCheck, IconHandStop } from '@tabler/icons-react'

export const LEVEL_ICONS = {
  allow: IconCheck,
  ask: IconHandStop,
  block: IconBan,
} satisfies Record<PartyPermissionLevel, unknown>
