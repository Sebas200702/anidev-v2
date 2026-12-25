/**
 * Takes a title's cards out of the rails and puts the same nodes back.
 *
 * @module domains/search/components/continue-shelf/cards
 */
import { CONTINUE_ROOT_SELECTOR } from './constants'

/** What {@link takeOutCards} took out. */
export interface TakenCards {
  /** Puts the cards back in their rail and place. */
  restore: () => void
  /** `false` once those sections were left or drawn again. */
  isLive: () => boolean
}

const showFilled = (rail: HTMLElement): void => {
  rail.hidden = !rail.querySelector('[data-continue-item]')
  const root = rail.closest<HTMLElement>(CONTINUE_ROOT_SELECTOR)
  if (root) {
    root.hidden = !root.querySelector('[data-continue-rail]:not([hidden])')
  }
}

/** Focus follows the card unless the viewer is already somewhere else. */
const focusRestored = (item: HTMLElement | undefined): void => {
  const active = document.activeElement
  if (active && active !== document.body && !active.closest('[data-toaster]')) {
    return
  }
  item
    ?.querySelector<HTMLElement>('[data-continue-link]')
    ?.focus({ preventScroll: true })
}

const takeOut = (card: HTMLElement) => {
  const item = card.closest<HTMLElement>('[data-continue-item]')
  const rail = card.closest<HTMLElement>('[data-continue-rail]')
  const root = card.closest<HTMLElement>(CONTINUE_ROOT_SELECTOR)
  const track = item?.parentElement
  if (!item || !rail || !root || !track) return []
  const neighbour = item.nextElementSibling ?? item.previousElementSibling
  const hadFocus = item.contains(document.activeElement)
  item.remove()
  if (hadFocus) {
    neighbour?.querySelector<HTMLElement>('[data-continue-link]')?.focus()
  }
  showFilled(rail)
  return [{ item, rail, root, track, drawn: root.dataset.continueRender ?? '' }]
}

/**
 * Removes every card of a title, moving focus to a neighbour and hiding what
 * is left empty.
 */
export const takeOutCards = (
  kind: 'anime' | 'manga',
  id: number
): TakenCards => {
  const taken = [
    ...document.querySelectorAll<HTMLElement>(
      `[data-continue-card="${kind}"][data-continue-id="${id}"]`
    ),
  ].flatMap(takeOut)
  const isLive = () =>
    taken.length > 0 &&
    taken.every(
      ({ root, drawn }) =>
        root.isConnected && (root.dataset.continueRender ?? '') === drawn
    )
  return {
    isLive,
    restore: () => {
      if (!isLive()) return
      for (const { item, rail, track } of taken) {
        const order = Number(item.dataset.continueOrder)
        const after = [...track.children].find(
          (other) =>
            Number((other as HTMLElement).dataset.continueOrder) > order
        )
        track.insertBefore(item, after ?? null)
        showFilled(rail)
      }
      focusRestored(taken[0]?.item)
    },
  }
}
