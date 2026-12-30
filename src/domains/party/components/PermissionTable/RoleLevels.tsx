/**
 * RoleLevels — what one role may do, a row per permission. For phones, where
 * the table has no room.
 *
 * @module domains/party/components/PermissionTable/RoleLevels
 */
import { LevelPicker } from '@party/components/LevelPicker'
import { PARTY_PERMISSIONS } from '@party/constants'
import type {
  PartyPermission,
  PartyPermissionLevel,
  PartyPermissionLevels,
} from '@party/types'
import { PERMISSION_COPY } from '@party/utils/permission-copy'
import { PERMISSION_ICONS } from './icons'
import { clientText } from '@shared/i18n/translate/client'

export interface RoleLevelsProps {
  /** Name of the role, for screen readers. */
  label: string
  levels: PartyPermissionLevels
  onChange: (permission: PartyPermission, level: PartyPermissionLevel) => void
}

export function RoleLevels({
  label,
  levels,
  onChange,
}: Readonly<RoleLevelsProps>) {
  return (
    <ul className="divide-border/60 border-border/60 divide-y border-b">
      {PARTY_PERMISSIONS.map((name) => {
        const PermissionIcon = PERMISSION_ICONS[name]
        return (
          <li key={name} className="flex min-h-11 items-center gap-2.5">
            <PermissionIcon
              aria-hidden="true"
              className="text-on-surface-muted size-5 shrink-0"
            />
            <span className="min-w-0 flex-1 text-sm leading-tight">
              {clientText(PERMISSION_COPY[name].title)}
            </span>
            <LevelPicker
              name={`role-${name}`}
              label={`${clientText(PERMISSION_COPY[name].title)}, ${label}`}
              value={levels[name]}
              onChange={(level) => onChange(name, level)}
            />
          </li>
        )
      })}
    </ul>
  )
}
