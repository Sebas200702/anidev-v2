/**
 * PersonLevels — the eight permissions of one person, marking the ones that
 * differ from their role.
 *
 * @module domains/party/components/PeopleTab/PersonLevels
 */
import { LevelLegend, LevelPicker } from '@party/components/LevelPicker'
import { PERMISSION_ICONS } from '@party/components/PermissionTable'
import { PARTY_PERMISSIONS } from '@party/constants'
import {
  type PartyMember,
  permissionsOf,
  setMemberLevel,
  usePartySession,
} from '@party/session'
import type { PartyPermission } from '@party/types'
import { PERMISSION_COPY } from '@party/utils/permission-copy'
import { clientText } from '@shared/i18n/translate/client'

export function PersonLevels({
  member,
  changed,
}: Readonly<{ member: PartyMember; changed: readonly PartyPermission[] }>) {
  const rolePermissions = usePartySession((state) => state.rolePermissions)
  const levels = permissionsOf(member, { rolePermissions })
  return (
    <>
      <LevelLegend />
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
              {changed.includes(name) ? (
                <span className="font-label text-editorial-ink text-10 tracking-[0.08em] uppercase">
                  {clientText('Changed')}
                </span>
              ) : null}
              <LevelPicker
                name={`person-${name}`}
                label={`${clientText(PERMISSION_COPY[name].title)}, ${member.name}`}
                value={levels[name]}
                onChange={(level) => void setMemberLevel(member, name, level)}
              />
            </li>
          )
        })}
      </ul>
    </>
  )
}
