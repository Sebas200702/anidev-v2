/**
 * Copies or shares the link of a room.
 *
 * @module domains/party/components/room-ticket/script
 */
import { shareLink } from '@components/share-button/helpers'
import { toastInvite } from '@party/utils/toast-invite'

export const initRoomTicket = (): (() => void) | undefined => {
  const ticket = document.querySelector<HTMLElement>('[data-room-ticket]')
  if (!ticket) return undefined
  const { code, name } = ticket.dataset
  const data = {
    title: `${name} - AniParty`,
    url: `${location.origin}/party/${code}`,
  }
  const copy = ticket.querySelector('[data-ticket-copy]')
  const share = ticket.querySelector<HTMLElement>('[data-ticket-share]')

  // Without the native sheet `shareLink` copies.
  const onCopy = async () =>
    toastInvite(await shareLink(data, { clipboard: navigator.clipboard }))
  const onShare = async () => toastInvite(await shareLink(data, navigator))

  if (share) share.hidden = !('share' in navigator)
  copy?.addEventListener('click', onCopy)
  share?.addEventListener('click', onShare)
  return () => {
    copy?.removeEventListener('click', onCopy)
    share?.removeEventListener('click', onShare)
  }
}
