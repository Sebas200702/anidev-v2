/**
 * PersonRow — one person: name, role and, for the host, their controls.
 *
 * @module domains/party/components/PeopleTab/PersonRow
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import { changedPermissions } from '@party/policies/permissions'
import { type PartyMember, usePartySession } from '@party/session'
import { formatHour } from '@party/utils/format-hour'
import { IconCrown, IconHeadphones } from '@tabler/icons-react'
import { PersonControls } from './PersonControls'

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

const describeArrival = ({ role, joinedAt }: PartyMember, isMe: boolean) => {
  if (isMe && role === 'host') return 'You, opened the room'
  return `${isMe ? 'You, joined' : 'Joined'} ${formatHour(joinedAt)}`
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
  const { name, role, overrides } = member
  const rolePermissions = usePartySession((state) => state.rolePermissions)
  const changes = changedPermissions(role, rolePermissions, overrides).length
  const isManaged = onOpen && role !== 'host'
  return (
    <li className="flex min-h-15 items-center gap-3 py-2 max-md:min-h-12 max-md:py-1">
      <PartyAvatar {...member} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{name}</span>
        {isManaged && changes > 0 ? (
          <span className="text-editorial-ink block text-xs">
            {changes} {changes === 1 ? 'change' : 'changes'}
          </span>
        ) : (
          <span className="text-on-surface-muted block text-xs">
            {describeArrival(member, isMe)}
          </span>
        )}
      </span>
      {isManaged ? (
        <PersonControls member={{ ...member, role }} onOpen={onOpen} />
      ) : (
        <RoleChip role={role} />
      )}
    </li>
  )
}
