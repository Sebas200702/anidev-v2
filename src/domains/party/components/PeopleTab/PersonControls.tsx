/**
 * PersonControls — what the host does with someone, from the list: their
 * role, their permissions and the way out of the room.
 *
 * @module domains/party/components/PeopleTab/PersonControls
 */
import {
  type PartyMember,
  changeMemberRole,
  takeOutMember,
} from '@party/session'
import { IconAdjustmentsHorizontal, IconUserX } from '@tabler/icons-react'
import { RolePicker } from './RolePicker'
import { clientText } from '@shared/i18n/translate/client'

const ICON_BUTTON =
  'text-on-surface-muted hover:text-on-surface focus-visible:outline-focus rounded-editorial grid size-9 shrink-0 cursor-pointer place-items-center focus-visible:outline-2 pointer-coarse:h-11'

export interface PersonControlsProps {
  member: PartyMember & { role: 'dj' | 'listener' }
  onOpen: (userId: string) => void
}

export function PersonControls({
  member: { userId, name, role },
  onOpen,
}: Readonly<PersonControlsProps>) {
  return (
    <>
      <RolePicker
        name={`role-${userId}`}
        person={name}
        role={role}
        isCompact
        onChange={(next) => void changeMemberRole(userId, next)}
      />
      <span className="-mr-2 -ml-2 flex">
        <button
          type="button"
          aria-label={clientText('Permissions of {name}', { name })}
          title={clientText('Permissions')}
          onClick={() => onOpen(userId)}
          className={ICON_BUTTON}
        >
          <IconAdjustmentsHorizontal aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          aria-label={clientText('Remove {name} from the room', { name })}
          title={clientText('Remove from the room')}
          onClick={(event) => void takeOutMember(userId, event.currentTarget)}
          className={`${ICON_BUTTON} hover:text-danger-soft!`}
        >
          <IconUserX aria-hidden="true" className="size-5" />
        </button>
      </span>
    </>
  )
}
