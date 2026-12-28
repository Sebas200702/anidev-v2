/**
 * AskCard — someone asks for a thing they may not do on their own.
 *
 * @module domains/party/components/RoomStage/AskCard
 */
import { PartyAvatar, type PartyFace } from '@party/components/PartyAvatar'
import { NOTE_CARD } from './note'
import { clientText } from '@shared/i18n/translate/client'

export interface AskCardProps {
  person: PartyFace
  /** "skip ahead". */
  what: string
  onAnswer: (isAccepted: boolean) => void
}

/** "{name} wants to {what}", with the name in bold wherever it falls. */
function AskLine({ name, what }: Readonly<{ name: string; what: string }>) {
  const line = clientText('{name} wants to {what}', { what })
  const [before, after] = line.split('{name}')
  return (
    <>
      {before}
      <b>{name}</b>
      {after}
    </>
  )
}

export function AskCard({ person, what, onAnswer }: Readonly<AskCardProps>) {
  return (
    <div className={NOTE_CARD}>
      <p className="flex items-center gap-2.5 text-sm">
        <PartyAvatar {...person} size="md" />
        <span className="line-clamp-2 min-w-0">
          <AskLine name={person.name} what={what} />
        </span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="button-primary min-h-11"
          onClick={() => onAnswer(true)}
        >
          {clientText('Go ahead')}
        </button>
        <button
          type="button"
          className="button-ghost min-h-11"
          onClick={() => onAnswer(false)}
        >
          {clientText('Not now')}
        </button>
      </div>
    </div>
  )
}
