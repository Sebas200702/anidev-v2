/**
 * Draws the cards of the continue section.
 *
 * @module domains/search/components/continue-shelf/render
 * @remarks
 * The page ships a `<template>` card per catalog (rendered by `ContinueCard`)
 * and the row of a manga-only rail; each entry clones one and fills the
 * `data-continue-*` hooks, so the cards carry the same markup and classes as
 * the rest of the design system.
 */
import { clientText } from '@shared/i18n/translate/client'
import { applyCardTitles } from '@anime/components/anime-card/titles'
import { setPictureSource } from '@components/picture/client'
import { clampPercent } from '@components/progress-bar/percent'
import { CONTINUE_LIMIT } from './constants'
import { toCardView } from './view-model'
import type { ContinueCardView, ContinueItem, ContinueRail } from './types'

const writeTitle = (node: HTMLElement, view: ContinueCardView): void => {
  node.textContent = view.title
  delete node.dataset.titleMain
  if (view.titleEnglish) node.dataset.titleEn = view.titleEnglish
  else delete node.dataset.titleEn
  if (view.titleJapanese) node.dataset.titleJa = view.titleJapanese
  else delete node.dataset.titleJa
}

/** One line, or label and detail apart where the card splits them. */
const writeMeta = (card: HTMLElement, view: ContinueCardView): void => {
  const label = card.querySelector('[data-continue-label]')
  const detail = card.querySelector('[data-continue-detail]')
  if (label && detail) {
    label.textContent = view.label
    detail.textContent = view.detail
    return
  }
  const meta = card.querySelector('[data-continue-meta]')
  if (meta)
    meta.textContent = [view.label, view.detail].filter(Boolean).join(' · ')
}

const fill = (card: HTMLElement, view: ContinueCardView): void => {
  card.dataset.continueId = String(view.id)
  card
    .querySelector('[data-continue-dismiss]')
    ?.setAttribute(
      'aria-label',
      clientText('Remove {title} from the list', { title: view.title })
    )
  const link = card.querySelector<HTMLAnchorElement>('[data-continue-link]')
  if (link) link.href = view.href
  for (const hook of ['title', 'spine']) {
    const node = card.querySelector<HTMLElement>(`[data-continue-${hook}]`)
    if (node) writeTitle(node, view)
  }
  writeMeta(card, view)
  const chip = card.querySelector<HTMLElement>('[data-continue-duration]')
  if (chip) {
    chip.textContent = view.duration
    chip.hidden = !view.duration
  }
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
  bar?.setAttribute(
    'aria-label',
    clientText('{title} progress', { title: view.title })
  )
  const barFill = card.querySelector<HTMLElement>('[data-progress-fill]')
  if (barFill) barFill.style.width = `${percent}%`
}

let renders = 0

const cardOf = (
  root: HTMLElement,
  item: ContinueItem,
  order: number,
  isChapterList: boolean
): HTMLLIElement | null => {
  const view = toCardView(item)
  const shape = isChapterList ? 'manga-row' : view.kind
  const template = root.querySelector<HTMLTemplateElement>(
    `template[data-continue-template="${shape}"]`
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
    const isChapterList = spec?.kinds.join() === 'manga'
    const cards = spec
      ? items
          .filter(({ kind }) => spec.kinds.includes(kind))
          .slice(0, CONTINUE_LIMIT)
          .map((item, order) => cardOf(root, item, order, isChapterList))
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
