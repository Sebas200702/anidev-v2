/**
 * AvatarStack — the first faces of a group and how many more there are.
 *
 * @module domains/party/components/PartyAvatar/AvatarStack
 */
import { PartyAvatar, type PartyFace } from './PartyAvatar'

export interface AvatarStackProps {
  people: readonly PartyFace[]
  /** Everyone, when `people` is only the first few. */
  total?: number
  max?: number
}

const RING = 'ring-surface ring-2'

export function AvatarStack({
  people,
  total = people.length,
  max = 5,
}: Readonly<AvatarStackProps>) {
  const shown = people.slice(0, max)
  const rest = total - shown.length
  return (
    <span aria-hidden="true" className="flex -space-x-1.5">
      {shown.map((person, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: names repeat and the order is fixed
        <PartyAvatar key={index} tone={index} {...person} className={RING} />
      ))}
      {rest > 0 ? (
        <span
          className={`font-label bg-surface-overlay text-on-surface-muted grid size-7 place-items-center rounded-full text-10 ${RING}`}
        >
          +{rest}
        </span>
      ) : null}
    </span>
  )
}
