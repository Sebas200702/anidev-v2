/**
 * RoomPanel — the side of a room: what is queued, who is here and the chat.
 *
 * @module domains/party/components/RoomPanel/RoomPanel
 */
import { ChatTab } from '@party/components/ChatTab'
import { PeopleTab } from '@party/components/PeopleTab'
import { RoomQueue } from '@party/components/RoomQueue'
import { usePartySession } from '@party/session'
import { useId, useState } from 'react'
import { type PanelTab, PanelTabs } from './PanelTabs'

const CONTENT = { queue: RoomQueue, people: PeopleTab, chat: ChatTab }

export function RoomPanel() {
  const [tab, setTab] = useState<PanelTab>('queue')
  const queued = usePartySession((state) => state.order.length)
  const people = usePartySession((state) => state.members.length)
  const unread = usePartySession((state) => state.unread)
  const isIn = usePartySession((state) => state.members.length > 0)
  const Content = CONTENT[tab]
  const id = useId()
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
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
        {isIn ? <Content /> : null}
      </div>
    </div>
  )
}
