/**
 * CopyInvite — copies the link of the room.
 *
 * @module domains/party/components/PeopleTab/CopyInvite
 */
import { usePartySession } from '@party/session'
import { toastInvite } from '@party/utils/toast-invite'
import { IconCopy } from '@tabler/icons-react'

export function CopyInvite() {
  const code = usePartySession((state) => state.code)
  const copy = () =>
    navigator.clipboard
      .writeText(`${location.origin}/party/${code}`)
      .then(() => toastInvite('copied'))
      .catch(() => toastInvite('failed'))
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="button-ghost min-h-11 shrink-0"
    >
      <IconCopy aria-hidden="true" className="size-4" />
      Copy invite link
    </button>
  )
}
