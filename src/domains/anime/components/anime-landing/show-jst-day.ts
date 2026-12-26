/**
 * Shows the list of the day Japan is on, among those the page carries.
 *
 * @module domains/anime/components/anime-landing/show-jst-day
 */
import { getJstDay } from '@anime/utils/jst'

/**
 * @param now - Current moment of the visitor
 * @returns Nothing; an unknown day leaves the server's choice on screen
 */
export const showJstDay = (now: Date): void => {
  const lists = document.querySelectorAll<HTMLElement>('[data-jst-day]')
  const day = String(getJstDay(now))
  if (![...lists].some((list) => list.dataset.jstDay === day)) return
  for (const list of lists) list.hidden = list.dataset.jstDay !== day
}
