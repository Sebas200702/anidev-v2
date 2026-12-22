/**
 * ChatMessages — what was said, newest at the bottom.
 *
 * @module domains/party/components/ChatTab/ChatMessages
 * @remarks
 * Follows new messages only while the person is at the bottom, so reading back
 * is never interrupted.
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import type { PartyChatMessage } from '@party/schemas'
import { formatHour } from '@party/utils/format-hour'
import { useLayoutEffect, useRef } from 'react'

export interface ChatMessagesProps {
  messages: readonly PartyChatMessage[]
  userId?: string
}

const NEAR_PX = 80

export function ChatMessages({
  messages,
  userId,
}: Readonly<ChatMessagesProps>) {
  const listRef = useRef<HTMLOListElement>(null)
  const isAtEnd = useRef(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when something is said
  useLayoutEffect(() => {
    const list = listRef.current
    if (list && isAtEnd.current) list.scrollTop = list.scrollHeight
  }, [messages])
  const onScroll = () => {
    const list = listRef.current
    if (list)
      isAtEnd.current =
        list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_PX
  }
  if (messages.length === 0)
    return (
      <p className="text-on-surface-muted m-auto text-center text-sm">
        Nobody has said anything yet.
      </p>
    )
  return (
    <ol
      ref={listRef}
      onScroll={onScroll}
      aria-label="Messages"
      aria-live="polite"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling area needs keyboard access
      tabIndex={0}
      className="scrollbar-plain focus-visible:outline-focus flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1 focus-visible:outline-2"
    >
      {messages.map((message) => (
        <li key={message.id} className="flex items-start gap-2.5 first:mt-auto">
          <PartyAvatar {...message} />
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline gap-2 text-13 leading-tight">
              <b
                className={`truncate ${message.userId === userId ? 'text-editorial-ink' : ''}`}
              >
                {message.userId === userId ? 'You' : message.name}
              </b>
              <time
                dateTime={new Date(message.sentAt).toISOString()}
                className="font-label text-on-surface-subtle text-11"
              >
                {formatHour(message.sentAt)}
              </time>
            </p>
            <p className="text-sm break-words whitespace-pre-wrap">
              {message.text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}
