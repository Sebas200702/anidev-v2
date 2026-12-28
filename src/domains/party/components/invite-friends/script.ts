/**
 * Copies the link or the code of a room and keeps the head count and the art of
 * the sheet current.
 *
 * @module domains/party/components/invite-friends/script
 */
import { setPictureSource } from '@components/picture/client'
import { shareLink } from '@components/share-button/helpers'
import { toSizedMediaUrl } from '@shared/utils/media-variant'
import { partySessionStore } from '@party/session/store'
import { toastCode, toastInvite } from '@party/utils/toast-invite'
import { clientText } from '@shared/i18n/translate/client'

const copyLink = async ({ code, name }: DOMStringMap) =>
  toastInvite(
    await shareLink(
      { title: `${name} - AniParty`, url: `${location.origin}/party/${code}` },
      // Without the native sheet `shareLink` copies.
      { clipboard: navigator.clipboard }
    )
  )

const copyCode = async ({ code = '' }: DOMStringMap) => {
  try {
    await navigator.clipboard.writeText(code)
    toastCode(true)
  } catch {
    toastCode(false)
  }
}

const showArt = (url?: string) => {
  for (const art of document.querySelectorAll<HTMLElement>(
    '[data-invite-art]'
  )) {
    const source = url && toSizedMediaUrl(url, 480)
    // The store fires often: reset the Picture only when the art changes.
    if (source && art.querySelector('img')?.getAttribute('src') !== source)
      setPictureSource(art, source)
    art.hidden = !url
  }
}

export const initInvite = (): (() => void) | undefined => {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-invite]')]
  if (cards.length === 0) return undefined
  const controller = new AbortController()
  const { signal } = controller
  for (const card of cards) {
    card
      .querySelector('[data-invite-link]')
      ?.addEventListener('click', () => void copyLink(card.dataset), { signal })
    card
      .querySelector('[data-invite-code]')
      ?.addEventListener('click', () => void copyCode(card.dataset), { signal })
  }
  const counts = document.querySelectorAll('[data-invite-count]')
  const stop = partySessionStore.subscribe(({ members, items, playback }) => {
    if (members.length === 0) return
    showArt(items?.[playback?.uid ?? '']?.artworkUrl)
    for (const count of counts)
      count.textContent = clientText('{count} in the room', {
        count: members.length,
      })
  })
  return () => {
    controller.abort()
    stop()
  }
}
