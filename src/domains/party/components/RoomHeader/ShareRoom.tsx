/**
 * ShareRoom — shares the link of the room, or copies it.
 *
 * @module domains/party/components/RoomHeader/ShareRoom
 */
import { shareLink } from '@components/share-button/helpers'
import { toastInvite } from '@party/utils/toast-invite'
import { IconUpload } from '@tabler/icons-react'

export interface ShareRoomProps {
  code: string
  name: string
  className: string
}

export function ShareRoom({ code, name, className }: Readonly<ShareRoomProps>) {
  const share = async () => {
    const url = `${location.origin}/party/${code}`
    toastInvite(
      await shareLink({ title: `${name} - AniParty`, url }, navigator)
    )
  }
  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label="Share the room"
      className={className}
    >
      <IconUpload aria-hidden="true" className="size-5" />
    </button>
  )
}
