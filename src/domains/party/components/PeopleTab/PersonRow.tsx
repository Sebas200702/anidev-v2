/**
 * PersonRow — one person: name, role and, for the host, their controls.
 *
 * @module domains/party/components/PeopleTab/PersonRow
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import { changedPermissions } from '@party/policies/permissions'
import {
  type PartyMember,
  setMemberRole,
  usePartySession,
} from '@party/session'
import { formatHour } from '@party/utils/format-hour'
import {
  IconAdjustmentsHorizontal,
  IconCrown,
  IconHeadphones,
} from '@tabler/icons-react'
import { RolePicker } from './RolePicker'

const CHIP =
  'font-label rounded-editorial inline-flex items-center gap-1.5 border px-2 py-1 text-10 tracking-[0.12em] uppercase'

function RoleChip({ role }: Readonly<{ role: PartyMember['role'] }>) {
  if (role === 'host')
    return (
      <span className={`${CHIP} bg-brand-700 border-brand-700 text-on-brand`}>
        <IconCrown aria-hidden="true" className="size-3.5" />
        Host
      </span>
    )
  return (
    <span className={`${CHIP} border-border-strong text-on-surface-muted`}>
      {role === 'dj' ? (
        <IconHeadphones aria-hidden="true" className="size-3.5" />
      ) : null}
      {role === 'dj' ? 'DJ' : 'Listener'}
    </span>
  )
}

export function PersonRow({
  member,
  isMe,
  onOpen,
}: Readonly<{
  member: PartyMember
  isMe: boolean
  /** Only the host decides about people. */
  onOpen?: (userId: string) => void
}>) {
  const { userId, name, role, overrides, joinedAt } = member
  const rolePermissions = usePartySession((state) => state.rolePermissions)
  const changes = changedPermissions(role, rolePermissions, overrides).length
  const isManaged = onOpen && role !== 'host'
  return (
    <li className="flex min-h-15 items-center gap-3 py-2">
      <PartyAvatar {...member} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">
          {name}
          {isMe ? <span className="text-on-surface-muted"> (you)</span> : null}
        </span>
        {isManaged && changes > 0 ? (
          <span className="text-editorial-ink block text-xs">
            {changes} {changes === 1 ? 'change' : 'changes'}
          </span>
        ) : (
          <span className="text-on-surface-muted block text-xs">
            Joined {formatHour(joinedAt)}
          </span>
        )}
      </span>
      {isManaged ? (
        <>
          <RolePicker
            name={`role-${userId}`}
            person={name}
            role={role}
            isCompact
            onChange={(next) => void setMemberRole(userId, next)}
          />
          <button
            type="button"
            aria-label={`Permissions of ${name}`}
            onClick={() => onOpen(userId)}
            className="text-on-surface-muted hover:text-on-surface focus-visible:outline-focus rounded-editorial grid size-9 shrink-0 cursor-pointer place-items-center focus-visible:outline-2 pointer-coarse:size-11"
          >
            <IconAdjustmentsHorizontal aria-hidden="true" className="size-5" />
          </button>
        </>
      ) : (
        <RoleChip role={role} />
      )}
    </li>
  )
}
