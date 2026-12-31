/**
 * Deals the three cards of {@link AnimeCta}.
 *
 * @module domains/anime/components/anime-cta/deal
 * @remarks The HTML is edge cached and the same for everybody, so the first
 * hand is drawn here from the season pool it carries. "Deal again" asks the
 * server for a new one, and falls back to that pool when it cannot.
 */
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { clientText } from '@shared/i18n/translate/client'

const HAND = 3
const PARTIAL = '/partials/pick/anime'

/**
 * Shows three cards of the pool, face down and numbered one to three.
 *
 * @param form - The `[data-anime-cta]` form
 * @param random - Source of the first card, `0` to `1`
 * @param offset - First card, when the draw follows a previous one
 */
export const dealCards = (
  form: HTMLFormElement,
  random: () => number = Math.random,
  offset?: number
): void => {
  const cards = [...form.querySelectorAll<HTMLElement>('[data-cta-card]')]
  const start = offset ?? Math.floor(random() * cards.length)
  const hand = new Set(
    Array.from({ length: HAND }, (_, index) => (start + index) % cards.length)
  )
  let position = 0
  for (const [index, card] of cards.entries()) {
    const input = card.querySelector('input')
    if (input) input.checked = false
    card.hidden = !hand.has(index)
    if (card.hidden) continue
    position += 1
    card.dataset.pos = String(position)
    for (const slot of card.querySelectorAll('[data-cta-slot]')) {
      slot.textContent = String(position)
    }
  }
  form.dataset.offset = String(start % cards.length)
}

/** Swaps in a hand drawn by the server; `false` when none arrives. */
const dealFromServer = async (form: HTMLFormElement): Promise<boolean> => {
  const list = form.querySelector('ul')
  if (!list) return false
  const exclude = [
    ...list.querySelectorAll<HTMLInputElement>(
      '[data-cta-card]:not([hidden]) input'
    ),
  ].map((input) => input.id.replace('tonight-', ''))
  try {
    const url = `${PARTIAL}?exclude=${exclude.join(',')}`
    const response = await fetch(localizeHref(url, pageLocale()))
    if (!response.ok) return false
    const html = await response.text()
    if (!html.includes('data-cta-card')) return false
    list.innerHTML = html
    return true
  } catch {
    return false
  }
}

const bind = (form: HTMLFormElement, random: () => number) => {
  if (form.dataset.bound !== undefined) return
  form.dataset.bound = ''
  const status = form.querySelector('[data-cta-status]')
  let isDealing = false
  dealCards(form, random)
  form.addEventListener('change', (event) => {
    const card = (event.target as Element).closest('[data-cta-card]')
    const title = card?.querySelector('h3')?.textContent
    if (status && title)
      status.textContent = clientText('{title} turned over', { title })
  })
  form.addEventListener('reset', async () => {
    if (status) status.textContent = ''
    if (isDealing) return
    isDealing = true
    form.dataset.dealt = ''
    if (await dealFromServer(form)) {
      // The pressed button left with its card.
      form.querySelector('input')?.focus()
    } else {
      dealCards(form, random, Number(form.dataset.offset) + HAND)
    }
    isDealing = false
  })
}

/** Deals every anime CTA of the page and wires its "Deal again". */
export const initAnimeCta = (random: () => number = Math.random): void => {
  const forms = document.querySelectorAll<HTMLFormElement>('[data-anime-cta]')
  for (const form of forms) bind(form, random)
}
