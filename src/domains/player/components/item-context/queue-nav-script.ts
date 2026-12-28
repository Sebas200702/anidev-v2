/**
 * Keeps the previous / next cards in step with the queue.
 *
 * @module domains/player/components/item-context/queue-nav-script
 * @remarks
 * The page is cached and the same for everyone, so its cards come from the
 * catalog. While its item is the one playing, the cards show (and play) what
 * the queue holds on each side instead.
 */
import { clientText } from '@shared/i18n/translate/client'
import { dispatch } from '@player/commands'
import { getCurrentUid } from '@player/services/queue'
import { playerStore } from '@player/stores/use-player-store/store'
import { parseDockItem } from '@player/utils/dock-item'
import { toSizedMediaUrl } from '@utils/media-variant'
import { NAV_THUMB_CLASSES } from './constants'
import {
  getQueueNav,
  type QueueNavCard,
  type QueueNavSide,
} from './queue-nav-model'
import type { NavSide } from './types'

const SIDES = ['previous', 'next'] as const
const THUMB_WIDTH = 160

const setSpoiler = (element: HTMLElement, kind: string, isOn: boolean) => {
  if (isOn) element.dataset.spoiler = kind
  else delete element.dataset.spoiler
  delete element.dataset.revealed
}

const paintThumb = (thumb: HTMLElement, card: QueueNavCard) => {
  thumb.className = `bg-surface relative flex-none overflow-hidden rounded-editorial ${NAV_THUMB_CLASSES[card.aspect]}`
  setSpoiler(thumb, 'thumb', card.hasSpoilers)
  thumb.replaceChildren()
  if (!card.imageUrl) return
  const image = document.createElement('img')
  image.className = 'size-full object-cover'
  image.alt = ''
  image.src = toSizedMediaUrl(card.imageUrl, THUMB_WIDTH)
  thumb.append(image)
}

const paintCard = (
  link: HTMLAnchorElement,
  side: NavSide,
  card: QueueNavCard
) => {
  const find = (name: string) => link.querySelector<HTMLElement>(`[${name}]`)
  const thumb = find('data-nav-thumb')
  const label = find('data-nav-label')
  const title = find('data-nav-title')
  link.setAttribute('href', card.href)
  const sideLabel =
    side === 'next' ? clientText('Next') : clientText('Previous')
  link.setAttribute('aria-label', `${sideLabel}: ${card.title}`)
  if (thumb) paintThumb(thumb, card)
  if (label) label.textContent = card.label
  if (title) {
    title.textContent = card.title
    setSpoiler(title, 'title', card.hasSpoilers)
  }
}

/** One side: paints queue cards and puts the page's own card back. */
const createSide = (slot: HTMLElement, side: NavSide) => {
  const original = [...slot.childNodes].map((node) => node.cloneNode(true))
  const pageHref = slot.querySelector('a')?.getAttribute('href')
  let shown = 'page'
  return (card: QueueNavSide) => {
    const key = typeof card === 'string' ? card : JSON.stringify(card)
    if (key === shown) return
    shown = key
    slot.toggleAttribute('data-from-queue', typeof card !== 'string')
    // The page knows its chapter's title and cover; the queue does not.
    const isPageChapter =
      typeof card !== 'string' &&
      card.aspect === 'page' &&
      card.href === pageHref
    if (card === 'page' || isPageChapter)
      return slot.replaceChildren(...original.map((n) => n.cloneNode(true)))
    const link = slot.querySelector<HTMLAnchorElement>('a')
    const empty = slot.querySelector<HTMLElement>('[data-nav-empty]')
    if (link) link.hidden = card === 'none'
    if (empty) empty.hidden = card !== 'none'
    if (link && card !== 'none') paintCard(link, side, card)
  }
}

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)

/** The queue moves, and the page follows it as with the player's buttons. */
const onClick = (event: MouseEvent) => {
  const slot = (event.target as Element).closest<HTMLElement>('[data-nav-side]')
  if (!slot?.hasAttribute('data-from-queue') || !isPlainClick(event)) return
  event.preventDefault()
  if (slot.dataset.navSide === 'next')
    dispatch({ type: 'next', reason: 'user' })
  else dispatch({ type: 'previous', positionSeconds: 0 })
}

/** Wires the cards of the page; returns the disposer. */
export const initQueueNav = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-queue-nav]')
  const dock = document.querySelector<HTMLElement>('[data-player-dock]')
  const item = parseDockItem(dock?.dataset.item)
  if (!root || !item) return undefined
  const sides = SIDES.flatMap((side) => {
    const slot = root.querySelector<HTMLElement>(`[data-nav-side="${side}"]`)
    return slot ? [{ side, paint: createSide(slot, side) }] : []
  })
  const update = () => {
    const { queue } = playerStore.getState()
    const nav = getQueueNav(queue, item.resourceId)
    // Moving on to another item: this page is about to be left as it is.
    if (!nav && getCurrentUid(queue) !== undefined) return
    for (const { side, paint } of sides) paint(nav?.[side] ?? 'page')
  }
  update()
  root.addEventListener('click', onClick)
  const unsubscribe = playerStore.subscribe((state, before) => {
    if (state.queue !== before.queue) update()
  })
  return () => {
    unsubscribe()
    root.removeEventListener('click', onClick)
  }
}
