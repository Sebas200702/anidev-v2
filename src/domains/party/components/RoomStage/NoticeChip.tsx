/**
 * NoticeChip — a passing line, with the picture of who it is about.
 *
 * @module domains/party/components/RoomStage/NoticeChip
 */
import { PartyAvatar, type PartyFace } from '@party/components/PartyAvatar'

export function NoticeChip({
  text,
  person,
}: Readonly<{ text: string; person?: PartyFace }>) {
  return (
    <span className="font-label rounded-editorial bg-scrim/85 animate-in fade-in inline-flex max-w-full items-center gap-2.5 border-2 border-dashed border-neutral-50 px-3 py-2 text-xs tracking-[0.08em] text-neutral-50 uppercase motion-reduce:animate-none">
      {person ? <PartyAvatar {...person} size="xs" /> : null}
      <span className="line-clamp-2 min-w-0">{text}</span>
    </span>
  )
}
