/**
 * Builds cards from the blank copies in the page.
 *
 * @module domains/user/components/onboarding-favorites/cards
 */
import { setPictureSource } from '@components/picture/client'
import type { FavoriteItem } from '@user/mappers/favorite-item'

const CARD_TEXTS = ['title', 'artist', 'meta', 'score'] as const

const createCard = (template: HTMLTemplateElement, item: FavoriteItem) => {
  const fragment = template.content.cloneNode(true) as DocumentFragment
  fragment
    .querySelector('[data-favorite]')
    ?.setAttribute('data-favorite', item.key)
  const image = fragment.querySelector('img')
  if (image) setPictureSource(image, item.imageUrl)
  fragment
    .querySelector('[data-card-score-box]')
    ?.toggleAttribute('hidden', !item.score)
  for (const name of CARD_TEXTS) {
    const element = fragment.querySelector(`[data-card-${name}]`)
    if (element) element.textContent = item[name]
  }
  const titleElement = fragment.querySelector<HTMLElement>('[data-card-title]')
  if (titleElement) {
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
