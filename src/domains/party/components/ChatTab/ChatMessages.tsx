/**
 * ChatMessages — what was said, newest at the bottom.
 *
 * @module domains/party/components/ChatTab/ChatMessages
 * @remarks
 * Follows new messages only while the person is at the bottom, so reading back
 * is never interrupted.
 */
import type { PartyChatMessage } from '@party/schemas'
import type { PartyMember, PartyMoment } from '@party/session'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { ChatLine, mergeEntries } from './ChatLine'
import { clientText } from '@shared/i18n/translate/client'

export interface ChatMessagesProps {
  messages: readonly PartyChatMessage[]
  moments: readonly PartyMoment[]
  /** Who is here: their colours. */
  members: readonly PartyMember[]
  userId?: string
}

const NEAR_PX = 80

export function ChatMessages({
  messages,
  moments,
  members,
  userId: me,
}: Readonly<ChatMessagesProps>) {
  const entries = useMemo(
    () => mergeEntries(messages, moments),
    [messages, moments]
  )
  const listRef = useRef<HTMLOListElement>(null)
  const isAtEnd = useRef(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when something is said
  useLayoutEffect(() => {
    const list = listRef.current
    if (list && isAtEnd.current) list.scrollTop = list.scrollHeight
  }, [entries])
  const onScroll = () => {
    const list = listRef.current
    if (list)
      isAtEnd.current =
        list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_PX
  }
  if (entries.length === 0)
    return (
      <p className="text-on-surface-muted m-auto text-center text-sm">
        {clientText('Nobody has said anything yet.')}
      </p>
    )
  return (
    <ol
      ref={listRef}
      onScroll={onScroll}
      aria-label={clientText('Messages')}
      aria-live="polite"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling area needs keyboard access
      tabIndex={0} // NOSONAR: same reason
      className="scrollbar-plain focus-visible:outline-focus flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1 focus-visible:outline-2"
    >
      {entries.map((entry) => {
        const userId = 'userId' in entry ? entry.userId : undefined
        return (
          <ChatLine
            key={entry.id}
            entry={entry}
            isMine={userId === me}
            tone={members.find((member) => member.userId === userId)?.tone}
          />
        )
      })}
    </ol>
  )
}
