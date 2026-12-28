/**
 * ShareRoom — opens the invite sheet of the room, on a phone.
 *
 * @module domains/party/components/RoomHeader/ShareRoom
 */
import { INVITE_MODAL_ID } from '@party/components/invite-friends/constants'
import { IconUpload } from '@tabler/icons-react'
import { clientText } from '@shared/i18n/translate/client'

export function ShareRoom({ className }: Readonly<{ className: string }>) {
  return (
    <button
      type="button"
      data-modal-open={INVITE_MODAL_ID}
      aria-label={clientText('Invite friends')}
      className={className}
    >
      <IconUpload aria-hidden="true" className="size-5" />
    </button>
  )
}
