/**
 * Deals three cards of the pool {@link AnimeCta} renders.
 *
 * @module domains/anime/components/anime-cta/deal
 * @remarks The HTML is edge cached and the same for everybody, so the draw
 * happens here. The cards are face down, so dealing is never seen.
 */
const HAND = 3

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

const bind = (form: HTMLFormElement, random: () => number) => {
  if (form.dataset.bound !== undefined) return
  form.dataset.bound = ''
  const status = form.querySelector('[data-cta-status]')
  dealCards(form, random)
  form.addEventListener('change', (event) => {
    const card = (event.target as Element).closest('[data-cta-card]')
    const title = card?.querySelector('h3')?.textContent
    if (status && title) status.textContent = `${title} turned over`
  })
  form.addEventListener('reset', () => {
    if (status) status.textContent = ''
    dealCards(form, random, Number(form.dataset.offset) + HAND)
  })
}

/** Deals every anime CTA of the page and wires its "Deal again". */
export const initAnimeCta = (random: () => number = Math.random): void => {
  const forms = document.querySelectorAll<HTMLFormElement>('[data-anime-cta]')
  for (const form of forms) bind(form, random)
}
