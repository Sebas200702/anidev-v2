/**
 * Draws the picked favourites: tray, tab counters and pressed cards.
 *
 * @module domains/user/components/onboarding-favorites/tray
 */
import { clientText } from '@shared/i18n/translate/client'
import { setPictureSource } from '@components/picture/client'
import { TRAY_SLOTS } from './constants'
import { describeCount, groupKeys } from './helpers'
import type { PickedItem } from './types'

const drawSlot = (slot: HTMLElement, item: PickedItem | undefined) => {
  slot.toggleAttribute('data-empty', !item)
  slot.dataset.traySlot = item?.key ?? ''
  if (!item) return
  slot
    .querySelector('[data-tray-remove]')
    ?.setAttribute(
      'aria-label',
      clientText('Remove {title}', { title: item.title })
    )
  const image = slot.querySelector('img')
  if (image && image.getAttribute('src') !== item.imageUrl) {
    setPictureSource(image, item.imageUrl)
  }
}

/** Updates everything in the step that depends on what is picked. */
export const drawPicked = (
  root: HTMLElement,
  picked: ReadonlyMap<string, PickedItem>
) => {
  const items = [...picked.values()]
  const slots = root.querySelectorAll<HTMLElement>('[data-tray-slot]')
  for (const [index, slot] of slots.entries()) drawSlot(slot, items[index])

  const count = root.querySelector('[data-tray-count]')
  if (count) count.textContent = describeCount(items.length)
  const extra = root.querySelector<HTMLElement>('[data-tray-extra]')
  if (extra) {
    extra.hidden = items.length <= TRAY_SLOTS
    extra.textContent = clientText('And {count} more', {
      count: items.length - TRAY_SLOTS,
    })
  }

  for (const [type, ids] of Object.entries(groupKeys(picked.keys()))) {
    const badge = root.querySelector<HTMLElement>(
      `[data-favorite-tab="${type}"] [data-tab-count]`
    )
    if (!badge) continue
    badge.hidden = ids.length === 0
    badge.textContent = String(ids.length)
  }

  for (const card of root.querySelectorAll<HTMLElement>('[data-favorite]')) {
    const { favorite = '' } = card.dataset
    card.setAttribute('aria-pressed', String(picked.has(favorite)))
  }
}
