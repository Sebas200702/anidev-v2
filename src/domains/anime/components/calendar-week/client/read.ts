/**
 * The entries the server wrote, read back from the page.
 *
 * @module domains/anime/components/calendar-week/client/read
 */
import type { AgendaEntry } from '@anime/utils/calendar-agenda'

export interface PageEntry extends AgendaEntry {
  element: HTMLElement
}

export const readEntries = (root: HTMLElement): PageEntry[] =>
  [...root.querySelectorAll<HTMLElement>('[data-entry]')].map((element) => ({
    element,
    kind: element.dataset.kind === 'manga' ? 'manga' : 'anime',
    date: element.dataset.date ?? '',
    at: element.dataset.at ? Number(element.dataset.at) : null,
    cover: element.dataset.cover ?? '',
  }))

export const setText = (
  root: ParentNode,
  selector: string,
  value: string
): void => {
  const element = root.querySelector(selector)
  if (element) element.textContent = value
}
