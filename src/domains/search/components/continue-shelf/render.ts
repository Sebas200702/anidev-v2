/**
 * Draws the cards of the continue section.
 *
 * @module domains/search/components/continue-shelf/render
 * @remarks
 * The page ships one `<template>` card per catalog (rendered by
 * `ContinueCard`); each entry clones it and fills the `data-continue-*`
 * hooks, so the cards carry the same markup and classes as the rest of the
 * design system.
 */
import { applyCardTitles } from '@anime/components/anime-card/titles'
import { setPictureSource } from '@components/picture/client'
import { clampPercent } from '@components/progress-bar/percent'
import { CONTINUE_LIMIT } from './constants'
import { toCardView } from './view-model'
import type { ContinueCardView, ContinueItem, ContinueRail } from './types'

const fill = (card: HTMLElement, view: ContinueCardView): void => {
  card.dataset.continueId = String(view.id)
  card
    .querySelector('[data-continue-dismiss]')
    ?.setAttribute('aria-label', `Remove ${view.title} from the list`)
  const link = card.querySelector<HTMLAnchorElement>('[data-continue-link]')
  if (link) link.href = view.href
  const title = card.querySelector<HTMLElement>('[data-continue-title]')
  if (title) {
    title.textContent = view.title
    delete title.dataset.titleMain
    if (view.titleEnglish) title.dataset.titleEn = view.titleEnglish
    else delete title.dataset.titleEn
    if (view.titleJapanese) title.dataset.titleJa = view.titleJapanese
    else delete title.dataset.titleJa
  }
  const meta = card.querySelector('[data-continue-meta]')
  if (meta)
    meta.textContent = [view.label, view.detail].filter(Boolean).join(' · ')
  const image = card.querySelector<HTMLImageElement>('[data-continue-image]')
  if (image && view.imageUrl) {
    setPictureSource(image, view.imageUrl)
    image.hidden = false
    // An episode still or page that fails to load gives way to the art of the title.
    if (view.fallbackUrl && view.fallbackUrl !== view.imageUrl) {
      image.addEventListener(
        'error',
        () => {
          setPictureSource(image, view.fallbackUrl)
        },
        { once: true }
      )
    }
  }
  const percent = clampPercent(view.percent)
  const bar = card.querySelector<HTMLElement>('[data-progress-bar]')
  bar?.setAttribute('aria-valuenow', String(percent))
  bar?.setAttribute('aria-label', `${view.title} progress`)
  const barFill = card.querySelector<HTMLElement>('[data-progress-fill]')
  if (barFill) barFill.style.width = `${percent}%`
}

let renders = 0

const cardOf = (
  root: HTMLElement,
  item: ContinueItem,
  order: number
): HTMLLIElement | null => {
  const view = toCardView(item)
  const template = root.querySelector<HTMLTemplateElement>(
    `template[data-continue-template="${view.kind}"]`
  )
  const card = template?.content.firstElementChild?.cloneNode(true)
  if (!(card instanceof HTMLElement)) return null
  fill(card, view)
  card.dataset.continueUpdated = item.updatedAt
  const slot = document.createElement('li')
  slot.className = 'flex min-w-0 snap-start'
  slot.dataset.continueItem = ''
  // Where an undo puts it back, however many neighbours are out.
  slot.dataset.continueOrder = String(order)
  slot.append(card)
  return slot
}

/**
 * Fills each rail with its entries and shows the section when any rail has
 * cards; otherwise it stays hidden.
 *
 * @returns Whether the section is visible
 */
export const renderContinue = (
  root: HTMLElement,
  items: readonly ContinueItem[],
  rails: readonly ContinueRail[]
): boolean => {
  let shown = false
  renders += 1
  root.dataset.continueRender = String(renders)
  for (const rail of root.querySelectorAll<HTMLElement>(
    '[data-continue-rail]'
  )) {
    const spec = rails.find(({ id }) => id === rail.dataset.continueRail)
    const cards = spec
      ? items
          .filter(({ kind }) => spec.kinds.includes(kind))
          .slice(0, CONTINUE_LIMIT)
          .map((item, order) => cardOf(root, item, order))
          .filter((card): card is HTMLLIElement => card !== null)
      : []
    rail.querySelector('[data-rail-track]')?.replaceChildren(...cards)
    rail.hidden = cards.length === 0
    shown ||= cards.length > 0
  }
  root.hidden = !shown
  applyCardTitles(root)
  return shown
}
