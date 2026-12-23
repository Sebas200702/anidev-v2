/**
 * MessageChip — something written in the chat, readable over the picture.
 *
 * @module domains/party/components/RoomStage/MessageChip
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import type { PartyChatMessage } from '@party/schemas'

export function MessageChip({
  message: { name, avatar, text },
  tone,
}: Readonly<{
  message: Pick<PartyChatMessage, 'name' | 'avatar' | 'text'>
  /** Their colour in the room. */
  tone?: number
}>) {
  return (
    <div className="rounded-editorial bg-scrim/90 animate-in fade-in flex w-80 max-w-full items-start gap-2.5 border-2 border-neutral-500 p-2.5 text-neutral-50 motion-reduce:animate-none">
      <PartyAvatar name={name} avatar={avatar} tone={tone} />
      <div className="min-w-0 text-sm leading-snug">
        <p className="font-bold">{name}</p>
        <p className="line-clamp-3 break-words">{text}</p>
      </div>
    </div>
  )
}
