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
import { clientText } from '@shared/i18n/translate/client'

const ROLES = {
  host: { label: 'Host', Glyph: IconCrown },
  dj: { label: 'DJ', Glyph: IconHeadphones },
  listener: { label: 'Listener', Glyph: undefined },
}

function RoleLabel({ role }: Readonly<{ role: PartyMember['role'] }>) {
  const { label, Glyph } = ROLES[role]
  return (
    <span className="font-label text-on-surface-muted inline-flex items-center gap-1.5 text-xs tracking-[0.06em] uppercase">
      {Glyph ? <Glyph aria-hidden="true" className="size-3.5" /> : null}
      {clientText(label)}
    </span>
  )
}

const describeArrival = ({ role, joinedAt }: PartyMember, isMe: boolean) => {
  if (isMe && role === 'host') return clientText('You, opened the room')
  return clientText(isMe ? 'You, joined {time}' : 'Joined {time}', {
    time: formatHour(joinedAt),
  })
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
    <li
      data-state={isMe ? 'current' : undefined}
      className="card-row min-h-15 gap-3! px-2 py-2 max-md:min-h-12 max-md:py-1"
    >
      <PartyAvatar {...member} size="md" />
      <span className="min-w-0 flex-1">
        <span className="card-title block truncate">{name}</span>
        {isManaged && changes > 0 ? (
          <span className="text-editorial-ink block text-xs">
            {clientText(changes === 1 ? '{count} change' : '{count} changes', {
              count: changes,
            })}
          </span>
        ) : (
          <span className="card-meta block">
            {describeArrival(member, isMe)}
          </span>
        )}
      </span>
      {isManaged ? (
        <PersonControls member={{ ...member, role }} onOpen={onOpen} />
      ) : (
        <RoleLabel role={role} />
      )}
    </li>
  )
}
