/**
 * AskCard — someone asks for a thing they may not do on their own.
 *
 * @module domains/party/components/RoomStage/AskCard
 */
import { PartyAvatar, type PartyFace } from '@party/components/PartyAvatar'

export interface AskCardProps {
  person: PartyFace
  /** "skip ahead". */
  what: string
  onAnswer: (isAccepted: boolean) => void
}

export function AskCard({ person, what, onAnswer }: Readonly<AskCardProps>) {
  return (
    <div className="rounded-editorial bg-scrim/95 pointer-events-auto flex w-80 max-w-full flex-col gap-3 border-2 border-dashed border-neutral-50 p-3.5 text-neutral-50">
      <p className="flex items-center gap-2.5 text-sm">
        <PartyAvatar {...person} />
        <span className="line-clamp-2 min-w-0">
          <b>{person.name}</b> wants to {what}
        </span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="button-primary min-h-11"
          onClick={() => onAnswer(true)}
        >
          Go ahead
        </button>
        <button
          type="button"
          className="button-ghost min-h-11"
          onClick={() => onAnswer(false)}
        >
          Not now
        </button>
      </div>
    </div>
  )
}
