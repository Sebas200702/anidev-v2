/**
 * RoomHeaderView — top line of a room, presentational.
 *
 * @module domains/party/components/RoomHeader/RoomHeaderView
 */
import { AvatarStack, type PartyFace } from '@party/components/PartyAvatar'
import { SyncGauge, type SyncStatus } from '@party/components/SyncGauge'
import { IconChevronDown, IconDoorExit } from '@tabler/icons-react'
import { ShareRoom } from './ShareRoom'
import { clientText } from '@shared/i18n/translate/client'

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
  /** The pressed button, for a question to point at. */
  onLeave: (anchor: HTMLElement) => void
}

export function RoomHeaderView({
  code,
  name,
  people,
  total,
  status,
  onLeave,
}: Readonly<RoomHeaderViewProps>) {
  return (
    <header className="flex items-center gap-x-5 gap-y-3 max-md:h-15 max-md:shrink-0 max-md:gap-1 max-md:px-4 md:flex-wrap md:pb-4.5">
      <a
        href="/party"
        aria-label={clientText('Back to AniParty')}
        className={`${ICON_BUTTON} -ml-2.5`}
      >
        <IconChevronDown aria-hidden="true" className="size-6" />
      </a>
      <div className="min-w-0 flex-1 md:flex-[1_1_18rem]">
        <nav
          aria-label={clientText('Breadcrumb')}
          className="plate-label mb-1.5 max-md:hidden"
        >
          <a
            href="/party"
            className="hover:text-on-surface focus-visible:outline-focus focus-visible:outline-2"
          >
            AniParty
          </a>
          <span aria-hidden="true"> › </span>
          <span aria-current="page">{clientText('Room {code}', { code })}</span>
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
        aria-label={clientText(
          total === 1
            ? '{count} person in the room'
            : '{count} people in the room',
          { count: total }
        )}
        className="max-md:hidden"
      >
        <AvatarStack people={people} total={total} />
      </span>
      <ShareRoom className={ICON_BUTTON} />
      <button
        type="button"
        className="button-ghost min-h-11 max-md:size-11 max-md:border-0! max-md:p-0!"
        onClick={(event) => onLeave(event.currentTarget)}
      >
        <IconDoorExit aria-hidden="true" className="size-5 md:size-4" />
        <span className="max-md:sr-only">{clientText('Leave')}</span>
      </button>
    </header>
  )
}
