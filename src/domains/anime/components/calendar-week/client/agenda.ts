/**
 * The selected day's list: hours, order, past entries, "Now" and the next
 * one.
 *
 * @module domains/anime/components/calendar-week/client/agenda
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  compareEntries,
  entryDate,
  type AgendaDay,
} from '@anime/utils/calendar-agenda'
import {
  dayTitle,
  formatClock,
  weekdayName,
  zonedParts,
} from '@anime/utils/calendar-time'
import { setText, type PageEntry } from './read'
import { revealEntry } from './reveal'

export interface AgendaState {
  day: string
  today: string
  now: number
  zone: string
}

/** Moves only the nodes out of place: this runs on every tick. */
const arrange = (list: Element | null, nodes: readonly Element[]) => {
  nodes.forEach((node, index) => {
    const current = list?.children[index] ?? null
    if (current !== node) list?.insertBefore(node, current)
  })
}

const paintEntry = (
  entry: PageEntry,
  { day, today, now, zone }: AgendaState
) => {
  const { element, at } = entry
  element.hidden = entryDate(entry, zone) !== day
  if (!element.hidden) revealEntry(element)
  if (entry.kind === 'manga') return
  if (at !== null && !element.hidden) {
    const { minutes } = zonedParts(at, zone)
    setText(element, '[data-local-time]', formatClock(minutes))
  }
  const past = at === null ? day < today : at < now
  element.classList.toggle('cal-past', past)
}

export const paintAgenda = (
  root: HTMLElement,
  entries: PageEntry[],
  summary: AgendaDay,
  state: AgendaState
): void => {
  const { day, today, now, zone } = state
  // The page holds one kind: chapters keep the server's order.
  const sorted = [...entries].sort(compareEntries)
  for (const entry of sorted) paintEntry(entry, state)
  const shown = sorted.filter((entry) => !entry.element.hidden)
  const chapters = shown.filter((entry) => entry.kind === 'manga')
  const title =
    day === today ? clientText('Today') : weekdayName(day).slice(0, 3)
  chapters.forEach(({ element }, index) => {
    const label = element.querySelector('[data-manga-label]')
    label?.classList.toggle('invisible', index > 0)
    label?.classList.toggle('max-md:hidden', index > 0)
    setText(element, '[data-manga-title]', title)
  })

  const episodes = shown.filter((entry) => entry.kind === 'anime')
  const next = episodes.find(({ at }) => at !== null && at >= now)
  for (const entry of entries) {
    entry.element
      .querySelector('[data-card]')
      ?.classList.toggle('cal-next', entry === next && day === today)
  }
  const line = root.querySelector<HTMLElement>('[data-now-line]')
  const jump = root.querySelector<HTMLElement>('[data-jump-now]')
  const split = day === today && episodes.length > 0
  if (jump) jump.hidden = !split
  const ordered: Element[] = sorted.map((entry) => entry.element)
  if (line) {
    const index = next ? ordered.indexOf(next.element) : ordered.length
    ordered.splice(index, 0, line)
  }
  arrange(root.querySelector('[data-episodes]'), ordered)
  if (line) {
    line.hidden = !split
    setText(line, '[data-now-time]', formatClock(zonedParts(now, zone).minutes))
  }

  setText(root, '[data-day-title]', dayTitle(day))
  // Chapter totals outnumber the cards: the server wrote them on the tab.
  const tab = root.querySelector<HTMLElement>(`[data-day-tab="${day}"]`)
  setText(
    root,
    '[data-day-count]',
    tab?.dataset.count ??
      clientText('{count} episodes', { count: summary.episodes })
  )
  const empty = root.querySelector<HTMLElement>('[data-day-empty]')
  if (empty) empty.hidden = summary.episodes + summary.chapters > 0
}
