/**
 * PeopleTab — everyone in the room, or one person's permissions.
 *
 * @module domains/party/components/PeopleTab/PeopleTab
 */
import { RULES_MODAL_ID } from '@party/components/RoomHeader'
import { ConfirmButton } from '@party/components/ConfirmButton'
import {
  closeRoom,
  selectHeir,
  selectMe,
  usePartySession,
} from '@party/session'
import { IconAdjustmentsHorizontal, IconX } from '@tabler/icons-react'
import { useState } from 'react'
import { PersonPanel } from './PersonPanel'
import { PersonRow } from './PersonRow'

export function PeopleTab() {
  const [openId, setOpenId] = useState<string | null>(null)
  const members = usePartySession((state) => state.members)
  const me = usePartySession(selectMe)
  const heir = usePartySession(selectHeir)
  const isHost = me?.role === 'host'
  const open = isHost
    ? members.find(({ userId, role }) => userId === openId && role !== 'host')
    : undefined
  if (open) return <PersonPanel member={open} onBack={() => setOpenId(null)} />
  const sorted = members.toSorted(
    (a, b) => Number(b.role === 'host') - Number(a.role === 'host')
  )
  return (
    <div className="scrollbar-plain -mr-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2 max-lg:max-h-[70dvh]">
      <ul className="divide-border/60 divide-y">
        {sorted.map((member) => (
          <PersonRow
            key={member.userId}
            member={member}
            isMe={member.userId === me?.userId}
            onOpen={isHost ? setOpenId : undefined}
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
          <button
            type="button"
            data-modal-open={RULES_MODAL_ID}
            className="button-secondary min-h-11 shrink-0"
          >
            <IconAdjustmentsHorizontal aria-hidden="true" className="size-4" />
            Room permissions
          </button>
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
