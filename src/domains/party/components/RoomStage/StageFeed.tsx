/**
 * StageFeed — over the picture: who did what, what people write, who asks for
 * something and what concerns oneself.
 *
 * @module domains/party/components/RoomStage/StageFeed
 * @remarks
 * The room's page shows it over its frame; the player shows it in fullscreen
 * and on other pages. A message is skipped while the chat itself is in view.
 */
import { answerAsk, usePartySession } from '@party/session'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import { useIsFullscreen } from '@player/components/MediaShell/use-fullscreen'
import { AskCard } from './AskCard'
import { MessageChip } from './MessageChip'
import { NoticeChip } from './NoticeChip'
import { StageCards } from './StageCards'

export function StageFeed() {
  const notices = usePartySession((state) => state.notices)
  const asks = usePartySession((state) => state.asks)
  const members = usePartySession((state) => state.members)
  const isChatOpen = usePartySession((state) => state.isChatOpen)
  const isFullscreen = useIsFullscreen()
  const status = usePlaybackStatus()
  // The player's own chip (loading, error) and the fullscreen title sit there.
  const isCornerTaken =
    isFullscreen || status === 'loading' || status === 'error'
  const find = (userId?: string) =>
    members.find((member) => member.userId === userId)
  return (
    <div
      data-room-feed
      className="pointer-events-none absolute inset-0 z-30 text-left"
    >
      <div
        aria-live="polite"
        className={`absolute left-3 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 sm:left-4.5 sm:max-w-1/2 ${isCornerTaken ? 'top-16' : 'top-3 group-has-[[data-frame-notice]]/dock:top-16 sm:top-4.5'}`}
      >
        {notices.map(({ id, text, actorId, message }) => {
          if (!message)
            return <NoticeChip key={id} text={text} person={find(actorId)} />
          return isChatOpen && !isFullscreen ? null : (
            <MessageChip
              key={id}
              message={message}
              tone={find(message.userId)?.tone}
            />
          )
        })}
      </div>
      <div
        className={`absolute inset-x-3 flex flex-col items-end gap-2 sm:right-4.5 sm:left-auto ${isFullscreen ? 'top-16' : 'top-3 sm:top-4.5'}`}
      >
        {asks.slice(0, 2).map(({ id, userId, what }) => (
          <AskCard
            key={id}
            person={find(userId) ?? { name: 'Someone' }}
            what={what}
            onAnswer={(isAccepted) => void answerAsk(id, isAccepted)}
          />
        ))}
      </div>
      <div
        className={`absolute inset-x-3 flex justify-end sm:right-4.5 ${isFullscreen ? 'bottom-28' : 'bottom-3 sm:bottom-4.5'}`}
      >
        <StageCards />
      </div>
    </div>
  )
}
