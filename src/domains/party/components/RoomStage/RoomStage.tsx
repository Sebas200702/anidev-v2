/**
 * RoomStage — goes into the room and shows, over its picture, who did what,
 * who asks for something and what is going on.
 *
 * @module domains/party/components/RoomStage/RoomStage
 * @remarks
 * Lives inside the room's dock, above the media layer; only its cards take
 * presses, so the player underneath keeps working.
 */
import {
  answerAsk,
  dismissEnding,
  joinParty,
  usePartySession,
} from '@party/session'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AskCard } from './AskCard'
import { NoticeChip } from './NoticeChip'
import { StageCards } from './StageCards'
import { StageRetry, StageState } from './StageState'

/** The frame takes the shape of what plays: a reader is taller than a video. */
const useDockShape = () => {
  const ref = useRef<HTMLDivElement>(null)
  const kind = usePartySession(
    ({ items, playback }) => items[playback?.uid ?? '']?.kind
  )
  useEffect(() => {
    const dock = ref.current?.closest<HTMLElement>('[data-player-dock]')
    if (dock) dock.dataset.kind = kind ?? ''
  }, [kind])
  return ref
}

export function RoomStage({ code }: Readonly<{ code: string }>) {
  const ref = useDockShape()
  const notices = usePartySession((state) => state.notices)
  const asks = usePartySession((state) => state.asks)
  const members = usePartySession((state) => state.members)
  const [hasFailed, setHasFailed] = useState(false)
  const enter = useCallback(async () => {
    setHasFailed(false)
    setHasFailed(!(await joinParty(code)).isOk)
  }, [code])
  useEffect(() => {
    void enter()
    return dismissEnding
  }, [enter])
  const find = (userId?: string) =>
    members.find((member) => member.userId === userId)
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-20">
      {hasFailed ? <StageRetry onRetry={enter} /> : <StageState />}
      <div
        aria-live="polite"
        className="absolute top-14 left-3 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 sm:left-4 sm:max-w-1/2"
      >
        {notices.map(({ id, text, actorId }) => (
          <NoticeChip key={id} text={text} person={find(actorId)} />
        ))}
      </div>
      <div className="absolute inset-x-3 top-3 flex flex-col items-end gap-2 sm:top-4 sm:right-4 sm:left-auto">
        {asks.slice(0, 2).map(({ id, userId, what }) => (
          <AskCard
            key={id}
            person={find(userId) ?? { name: 'Someone' }}
            what={what}
            onAnswer={(isAccepted) => void answerAsk(id, isAccepted)}
          />
        ))}
      </div>
      <div className="absolute inset-x-3 bottom-3 flex justify-end sm:right-4 sm:bottom-4">
        <StageCards />
      </div>
    </div>
  )
}
