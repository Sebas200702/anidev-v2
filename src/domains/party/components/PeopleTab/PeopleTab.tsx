/**
 * PeopleTab — everyone in the room, and the host's way into the permissions.
 *
 * @module domains/party/components/PeopleTab/PeopleTab
 */
import { RulesButton } from '@party/components/RulesButton'
import { ConfirmButton } from '@party/components/ConfirmButton'
import {
  closeRoom,
  selectHeir,
  selectMe,
  usePartySession,
} from '@party/session'
import { IconAdjustmentsHorizontal, IconX } from '@tabler/icons-react'
import { CopyInvite } from './CopyInvite'
import { PhoneRules } from './PhoneRules'
import { PersonRow } from './PersonRow'

export function PeopleTab({
  onOpen,
}: Readonly<{ onOpen: (userId: string) => void }>) {
  const members = usePartySession((state) => state.members)
  const me = usePartySession(selectMe)
  const heir = usePartySession(selectHeir)
  const isHost = me?.role === 'host'
  const sorted = members.toSorted(
    (a, b) => Number(b.role === 'host') - Number(a.role === 'host')
  )
  return (
    <div className="scrollbar-plain -mr-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2 max-lg:max-h-[70dvh]">
      {isHost ? <PhoneRules /> : null}
      <ul className="divide-border/60 border-border/60 divide-y border-b">
        {sorted.map((member) => (
          <PersonRow
            key={member.userId}
            member={member}
            isMe={member.userId === me?.userId}
            onOpen={isHost ? onOpen : undefined}
          />
        ))}
      </ul>
      {isHost ? (
        <>
          {heir ? (
            <p className="text-on-surface-muted text-13">
              If you leave, {heir.name} becomes host: they've been here the
              longest.
            </p>
          ) : null}
          <RulesButton className="button-secondary min-h-11 shrink-0">
            <IconAdjustmentsHorizontal aria-hidden="true" className="size-4" />
            Room permissions
          </RulesButton>
          <CopyInvite />
          <span aria-hidden="true" className="bg-border h-px shrink-0" />
          <ConfirmButton
            icon={<IconX aria-hidden="true" className="size-4" />}
            label="Close room for everyone"
            question="Press again to close it"
            onConfirm={closeRoom}
          />
        </>
      ) : null}
    </div>
  )
}
