/**
 * PersonControls — what the host does with someone, from the list: their
 * role, their permissions and the way out of the room.
 *
 * @module domains/party/components/PeopleTab/PersonControls
 */
import { type PartyMember, removeMember, setMemberRole } from '@party/session'
import { IconAdjustmentsHorizontal, IconUserX } from '@tabler/icons-react'
import { useState } from 'react'
import { RolePicker } from './RolePicker'

const ICON_BUTTON =
  'text-on-surface-muted hover:text-on-surface focus-visible:outline-focus rounded-editorial grid size-9 shrink-0 cursor-pointer place-items-center focus-visible:outline-2 pointer-coarse:h-11'

/** "Keep" takes the place, and the focus, of the button just pressed. */
const takeFocus = (button: HTMLButtonElement | null) => button?.focus()

export interface PersonControlsProps {
  member: PartyMember & { role: 'dj' | 'listener' }
  onOpen: (userId: string) => void
}

export function PersonControls({
  member: { userId, name, role },
  onOpen,
}: Readonly<PersonControlsProps>) {
  const [isRemoving, setIsRemoving] = useState(false)
  if (isRemoving)
    return (
      <fieldset
        aria-label={`Remove ${name} from the room?`}
        className="flex shrink-0 gap-2"
      >
        <button
          type="button"
          className="button-destructive min-h-9 px-3 pointer-coarse:min-h-11"
          onClick={() => {
            setIsRemoving(false)
            void removeMember(userId)
          }}
        >
          Remove
        </button>
        <button
          type="button"
          ref={takeFocus}
          className="button-ghost min-h-9 px-3 pointer-coarse:min-h-11"
          onClick={() => setIsRemoving(false)}
        >
          Keep
        </button>
      </fieldset>
    )
  return (
    <>
      <RolePicker
        name={`role-${userId}`}
        person={name}
        role={role}
        isCompact
        onChange={(next) => void setMemberRole(userId, next)}
      />
      <span className="-mr-2 -ml-2 flex">
        <button
          type="button"
          aria-label={`Permissions of ${name}`}
          title="Permissions"
          onClick={() => onOpen(userId)}
          className={ICON_BUTTON}
        >
          <IconAdjustmentsHorizontal aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${name} from the room`}
          title="Remove from the room"
          onClick={() => setIsRemoving(true)}
          className={`${ICON_BUTTON} hover:text-danger-soft!`}
        >
          <IconUserX aria-hidden="true" className="size-5" />
        </button>
      </span>
    </>
  )
}
