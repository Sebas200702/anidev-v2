/**
 * ChatLine — one message, or something that happened between them.
 *
 * @module domains/party/components/ChatTab/ChatLine
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import type { PartyChatMessage } from '@party/schemas'
import type { PartyMoment } from '@party/session'
import { formatHour } from '@party/utils/format-hour'
import { clientText } from '@shared/i18n/translate/client'

export type ChatEntry = PartyChatMessage | PartyMoment

/** What was said and what happened, in order. */
export const mergeEntries = (
  messages: readonly PartyChatMessage[],
  moments: readonly PartyMoment[]
): readonly ChatEntry[] =>
  [...messages, ...moments].toSorted((a, b) => a.sentAt - b.sentAt)

export interface ChatLineProps {
  entry: ChatEntry
  isMine: boolean
  tone?: number
}

export function ChatLine({ entry, isMine, tone }: Readonly<ChatLineProps>) {
  if (!('userId' in entry))
    return (
      <li className="font-label text-on-surface-muted text-11 text-center tracking-[0.04em] first:mt-auto">
        {entry.text}
      </li>
    )
  return (
    <li className="flex items-start gap-2.5 first:mt-auto">
      <PartyAvatar {...entry} tone={tone} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 text-sm leading-tight">
          <b className="truncate">{isMine ? clientText('You') : entry.name}</b>
          <time
            dateTime={new Date(entry.sentAt).toISOString()}
            className="font-label text-on-surface-subtle text-11"
          >
            {formatHour(entry.sentAt)}
          </time>
        </p>
        <p className="text-sm break-words whitespace-pre-wrap">{entry.text}</p>
      </div>
    </li>
  )
}
