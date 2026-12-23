/**
 * RoomPanel — the side of a room: what is queued, who is here and the chat.
 *
 * @module domains/party/components/RoomPanel/RoomPanel
 */
import { ChatTab } from '@party/components/ChatTab'
import { PeopleTab, PersonView } from '@party/components/PeopleTab'
import { RoomQueue } from '@party/components/RoomQueue'
import { usePartySession } from '@party/session'
import { useMediaQuery } from '@hooks/use-media-query'
import { useId, useState } from 'react'
import { type PanelTab, PanelTabs } from './PanelTabs'

export function RoomPanel() {
  const [tab, setTab] = useState<PanelTab>('queue')
  const queued = usePartySession((state) => state.order.length)
  const people = usePartySession((state) => state.members.length)
  const unread = usePartySession((state) => state.unread)
  const isIn = usePartySession((state) => state.members.length > 0)
  const [openId, setOpenId] = useState<string | null>(null)
  const isPhone = useMediaQuery('(max-width: 767px)')
  // Someone who left, or took over, has nothing to set up any more.
  const isOpen = usePartySession(({ members }) =>
    members.some(({ userId, role }) => userId === openId && role !== 'host')
  )
  const person =
    openId && isOpen ? (
      <PersonView userId={openId} onBack={() => setOpenId(null)} />
    ) : null
  const id = useId()
  if (person && !isPhone) return person
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <PanelTabs
        current={tab}
        counts={{ queue: queued, people, chat: unread }}
        onChange={setTab}
        id={id}
      />
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${tab}`}
        className="flex min-h-0 flex-1 flex-col"
      >
        {isIn && tab === 'queue' ? <RoomQueue /> : null}
        {isIn && tab === 'people' ? <PeopleTab onOpen={setOpenId} /> : null}
        {isIn && tab === 'chat' ? <ChatTab /> : null}
      </div>
      {person}
    </div>
  )
}
