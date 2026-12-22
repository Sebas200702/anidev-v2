/**
 * RoomHeaderView — top line of a room, presentational.
 *
 * @module domains/party/components/RoomHeader/RoomHeaderView
 */
import { AvatarStack, type PartyFace } from '@party/components/PartyAvatar'
import { SyncGauge, type SyncStatus } from '@party/components/SyncGauge'
import { IconLogout } from '@tabler/icons-react'
import { LEAVE_MODAL_ID } from './constants'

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
    <header className="flex flex-wrap items-center gap-x-5 gap-y-3 pb-4.5">
      <div className="min-w-0 flex-[1_1_18rem]">
        <nav aria-label="Breadcrumb" className="plate-label mb-1.5">
          <a
            href="/party"
            className="hover:text-on-surface focus-visible:outline-focus focus-visible:outline-2"
          >
            AniParty
          </a>
          <span aria-hidden="true"> › </span>
          <span aria-current="page">Room {code}</span>
        </nav>
        <h1 className="font-heading truncate text-22 leading-tight font-bold uppercase sm:text-28">
          {name}
        </h1>
      </div>
      {status ? <SyncGauge status={status} /> : null}
      <span
        role="img"
        aria-label={`${total} ${total === 1 ? 'person' : 'people'} in the room`}
        className="max-sm:hidden"
      >
        <AvatarStack people={people} total={total} />
      </span>
      <button
        type="button"
        className="button-ghost min-h-11 max-sm:ml-auto"
        {...(isAskingFirst
          ? { 'data-modal-open': LEAVE_MODAL_ID }
          : { onClick: onLeave })}
      >
        <IconLogout aria-hidden="true" className="size-4" />
        Leave
      </button>
    </header>
  )
}
