/**
 * AskCard — someone asks for a thing they may not do on their own.
 *
 * @module domains/party/components/RoomStage/AskCard
 */
import { PartyAvatar, type PartyFace } from '@party/components/PartyAvatar'
import { NOTE_CARD } from './note'

export interface AskCardProps {
  person: PartyFace
  /** "skip ahead". */
  what: string
  onAnswer: (isAccepted: boolean) => void
}

export function AskCard({ person, what, onAnswer }: Readonly<AskCardProps>) {
  return (
    <div className={NOTE_CARD}>
      <p className="flex items-center gap-2.5 text-sm">
        <PartyAvatar {...person} size="md" />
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
