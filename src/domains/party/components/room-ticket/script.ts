/**
 * Copies or shares the link of a room.
 *
 * @module domains/party/components/room-ticket/script
 */
import { shareLink } from '@components/share-button/helpers'

const SAID_MS = 2000

export const initRoomTicket = (): (() => void) | undefined => {
  const ticket = document.querySelector<HTMLElement>('[data-room-ticket]')
  if (!ticket) return undefined
  const { code, name } = ticket.dataset
  const data = {
    title: `${name} - AniParty`,
    url: `${location.origin}/party/${code}`,
  }
  const copy = ticket.querySelector('[data-ticket-copy]')
  const text = ticket.querySelector('[data-ticket-text]')
  const share = ticket.querySelector<HTMLElement>('[data-ticket-share]')
  let timer: ReturnType<typeof setTimeout> | undefined

  const onCopy = async () => {
    // Without the native sheet `shareLink` copies.
    const outcome = await shareLink(data, { clipboard: navigator.clipboard })
    if (text) text.textContent = outcome === 'copied' ? 'Copied' : 'Not copied'
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (text) text.textContent = 'Copy link'
    }, SAID_MS)
  }
  const onShare = () => void shareLink(data, navigator)

  if (share) share.hidden = !('share' in navigator)
  copy?.addEventListener('click', onCopy)
  share?.addEventListener('click', onShare)
  return () => {
    clearTimeout(timer)
    copy?.removeEventListener('click', onCopy)
    share?.removeEventListener('click', onShare)
  }
}
