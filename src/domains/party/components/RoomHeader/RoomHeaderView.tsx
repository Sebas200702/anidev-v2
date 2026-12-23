/**
 * RoomHeaderView — top line of a room, presentational.
 *
 * @module domains/party/components/RoomHeader/RoomHeaderView
 */
import { AvatarStack, type PartyFace } from '@party/components/PartyAvatar'
import { SyncGauge, type SyncStatus } from '@party/components/SyncGauge'
import { IconChevronDown, IconDoorExit } from '@tabler/icons-react'
import { LEAVE_MODAL_ID } from './constants'
import { ShareRoom } from './ShareRoom'

/** Icons of the bar a phone has instead of the site's header. */
const ICON_BUTTON =
  'focus-visible:outline-focus grid size-11 shrink-0 cursor-pointer place-items-center focus-visible:outline-2 md:hidden'

export interface RoomHeaderViewProps {
  code: string
  name: string
  people: readonly PartyFace[]
  total: number
  /** Nothing to say once the room is over. */
  status?: SyncStatus
  /** Leaving asks first: the room goes to someone else, or closes. */
  isAskingFirst: boolean
  onLeave: () => void
}

export function RoomHeaderView({
  code,
  name,
  people,
  total,
  status,
  isAskingFirst,
  onLeave,
}: Readonly<RoomHeaderViewProps>) {
  return (
    <header className="flex items-center gap-x-5 gap-y-3 max-md:h-15 max-md:shrink-0 max-md:gap-1 max-md:px-4 md:flex-wrap md:pb-4.5">
      <a
        href="/party"
        aria-label="Back to AniParty"
        className={`${ICON_BUTTON} -ml-2.5`}
      >
        <IconChevronDown aria-hidden="true" className="size-6" />
      </a>
      <div className="min-w-0 flex-1 md:flex-[1_1_18rem]">
        <nav
          aria-label="Breadcrumb"
          className="plate-label mb-1.5 max-md:hidden"
        >
          <a
            href="/party"
            className="hover:text-on-surface focus-visible:outline-focus focus-visible:outline-2"
          >
            AniParty
          </a>
          <span aria-hidden="true"> › </span>
          <span aria-current="page">Room {code}</span>
        </nav>
        <h1 className="font-heading truncate text-15 leading-tight font-bold md:text-28 md:uppercase">
          {name}
        </h1>
        <p className="font-label text-on-surface-muted text-11 tracking-[0.06em] md:hidden">
          {code}
        </p>
      </div>
      {status ? (
        <span className="max-md:hidden">
          <SyncGauge status={status} />
        </span>
      ) : null}
      <span
        role="img"
        aria-label={`${total} ${total === 1 ? 'person' : 'people'} in the room`}
        className="max-md:hidden"
      >
        <AvatarStack people={people} total={total} />
      </span>
      <ShareRoom code={code} name={name} className={ICON_BUTTON} />
      <button
        type="button"
        className="button-ghost min-h-11 max-md:size-11 max-md:border-0! max-md:p-0!"
        {...(isAskingFirst
          ? { 'data-modal-open': LEAVE_MODAL_ID }
          : { onClick: onLeave })}
      >
        <IconDoorExit aria-hidden="true" className="size-5 md:size-4" />
        <span className="max-md:sr-only">Leave</span>
      </button>
    </header>
  )
}
