/**
 * Builds cards from the blank copies in the page.
 *
 * @module domains/user/components/onboarding-favorites/cards
 */
import { setPictureSource } from '@components/picture/client'
import type { FavoriteItem } from '@user/mappers/favorite-item'
import { getCardLine } from './helpers'

const createCard = (template: HTMLTemplateElement, item: FavoriteItem) => {
  const fragment = template.content.cloneNode(true) as DocumentFragment
  fragment
    .querySelector('[data-favorite]')
    ?.setAttribute('data-favorite', item.key)
  const image = fragment.querySelector('img')
  if (image) setPictureSource(image, item.imageUrl)
  const line = fragment.querySelector('[data-card-meta]')
  if (line) line.textContent = getCardLine(item)
  const titleElement = fragment.querySelector<HTMLElement>('[data-card-title]')
  if (titleElement) {
    titleElement.textContent = item.title
    if (item.titleEnglish) {
      titleElement.dataset.titleEn = item.titleEnglish
    }
    if (item.titleJapanese) {
      titleElement.dataset.titleJa = item.titleJapanese
    }
  }
  return fragment
}

/** Creates a card per item; songs get a square cover. */
export const createCards = (
  root: HTMLElement,
  items: FavoriteItem[],
  isSquare: boolean
): DocumentFragment[] => {
  const template = root.querySelector<HTMLTemplateElement>(
    `[data-card-template="${isSquare ? 'square' : 'poster'}"]`
  )
  return template ? items.map((item) => createCard(template, item)) : []
}

/** Reads back what the tray needs from a card. */
export const readCard = (card: HTMLElement) => ({
  key: card.dataset.favorite ?? '',
  title: card.querySelector('[data-card-title]')?.textContent?.trim() ?? '',
  imageUrl: card.querySelector('img')?.getAttribute('src') ?? '',
})
