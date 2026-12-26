/**
 * Moves the week to the viewer's time zone and switches day and kind without
 * a navigation.
 *
 * @module domains/anime/components/calendar-week/client/script
 */
import { summarizeWeek } from '@anime/utils/calendar-agenda'
import { weekStart, zonedParts } from '@anime/utils/calendar-time'
import { calendarHref } from '@anime/utils/calendar-url'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { ZONE_CHANGE_EVENT } from '@anime/components/calendar-zone/client'
import { mountOnPage } from '@utils/mount-on-page'
import { paintAgenda } from './agenda'
import { paintNextOnAir, paintToday } from './hero'
import { bindWeek } from './events'
import { readEntries } from './read'
import { paintDayTabs, paintKindTabs } from './tabs'

const TICK_MS = 30_000

const mount = () => {
  const root = document.querySelector<HTMLElement>('[data-calendar-week]')
  if (!root) return undefined
  const entries = readEntries(root)
  const { monday = '', pinned } = root.dataset
  const params = new URLSearchParams(location.search)

  const today = () => zonedParts(Date.now(), viewerZone()).date
  // The server picked Japan's week; a viewer on another week gets their own.
  if (pinned === undefined && weekStart(today()) !== monday) {
    location.replace(calendarHref({ week: weekStart(today()) }))
    return undefined
  }
  let day = params.get('day') ?? ''
  if (weekStart(day || today()) !== monday) {
    day = weekStart(today()) === monday ? today() : monday
  } else if (!day) day = today()
  let kind = root.dataset.kind ?? 'all'
  const isThisWeek = () => weekStart(today()) === monday

  const paint = () => {
    const zone = viewerZone()
    const now = Date.now()
    const days = summarizeWeek(entries, monday, zone)
    const summary = days.find((entry) => entry.date === day) ?? days[0]
    root.dataset.kind = kind
    paintToday(today())
    paintDayTabs(root, days, day, today())
    paintKindTabs(root, summary, kind)
    paintAgenda(root, entries, summary, { day, today: today(), now, zone })
    if (isThisWeek()) paintNextOnAir(entries, now, zone)
  }

  const unbind = bindWeek(root, {
    selectDay: (next) => {
      day = next
      paint()
    },
    selectKind: (next) => {
      kind = next
      paint()
    },
    url: () =>
      calendarHref({ week: monday, day, kind: kind === 'all' ? null : kind }),
  })
  paint()
  root
    .querySelector('[data-day-tab][aria-current]')
    ?.scrollIntoView({ block: 'nearest', inline: 'end' })
  const timer = setInterval(paint, TICK_MS)
  document.addEventListener(ZONE_CHANGE_EVENT, paint)

  return () => {
    clearInterval(timer)
    unbind()
    document.removeEventListener(ZONE_CHANGE_EVENT, paint)
  }
}

export const initCalendarWeek = (): void => {
  mountOnPage('[data-calendar-week]', mount)
}
