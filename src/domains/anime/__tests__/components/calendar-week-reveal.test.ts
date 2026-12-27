// @vitest-environment happy-dom
/**
 * Unit tests for the calendar entries that stay inert until first shown.
 *
 * @module domains/anime/__tests__/components/calendar-week-reveal
 */
import { paintAgenda } from '@anime/components/calendar-week/client/agenda'
import { paintNextOnAir } from '@anime/components/calendar-week/client/hero'
import { readEntries } from '@anime/components/calendar-week/client/read'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// 2026-01-05 12:00 and 2026-01-06 12:00, UTC.
const MONDAY_AT = Date.UTC(2026, 0, 5, 12)
const TUESDAY_AT = Date.UTC(2026, 0, 6, 12)

const entry = (date: string, at: number, id: number) => `
  <li data-entry data-kind="anime" data-date="${date}" data-at="${at}"
    data-href="/anime/${id}/x" hidden>
    <template><time data-local-time>21:00</time><div data-card></div></template>
  </li>`

const root = () => document.body
const items = () => [...root().querySelectorAll<HTMLElement>('[data-entry]')]
const paint = (day: string, zone = 'UTC') =>
  paintAgenda(
    root(),
    readEntries(root()),
    { date: day, episodes: 1, chapters: 0, covers: [] },
    { day, today: '2026-01-05', now: MONDAY_AT - 1000, zone }
  )

describe('calendar entries revealed on first show', () => {
  beforeEach(() => {
    document.body.innerHTML = `<ol data-episodes>
      ${entry('2026-01-05', MONDAY_AT, 1)}
      ${entry('2026-01-06', TUESDAY_AT, 2)}
      <li data-now-line hidden><span data-now-time></span></li>
    </ol><a data-next-on-air></a>`
  })

  it('reveals only the selected day, with the viewer hour', () => {
    paint('2026-01-06', 'America/Bogota')
    const [monday, tuesday] = items()
    expect(tuesday.querySelector('template')).toBeNull()
    expect(tuesday.querySelector('[data-local-time]')?.textContent).toBe(
      '07:00'
    )
    expect(monday.querySelector('template')).not.toBeNull()
    expect(monday.querySelector('[data-card]')).toBeNull()
  })

  it('does not duplicate an entry shown twice', () => {
    paint('2026-01-05')
    paint('2026-01-06')
    paint('2026-01-05')
    expect(items()[0].querySelectorAll('[data-card]')).toHaveLength(1)
    expect(
      items()[0].querySelector('[data-card]')?.classList.contains('cal-next')
    ).toBe(true)
  })

  it('links the next on air while its entry is still inert', () => {
    paintNextOnAir(readEntries(root()), TUESDAY_AT - 1000, 'UTC')
    const card = root().querySelector('[data-next-on-air]')
    expect(card?.getAttribute('href')).toBe('/anime/2/x')
  })

  it('counts the episodes of the anime view', () => {
    document.body.innerHTML += '<span data-day-count></span>'
    paint('2026-01-05')
    expect(root().querySelector('[data-day-count]')?.textContent).toBe(
      '1 episodes'
    )
  })

  it('moves no node when the order is unchanged', () => {
    paint('2026-01-05')
    const list = root().querySelector('ol') as HTMLElement
    const append = vi.spyOn(list, 'append')
    const insert = vi.spyOn(list, 'insertBefore')
    paint('2026-01-05')
    expect(append).not.toHaveBeenCalled()
    expect(insert).not.toHaveBeenCalled()
  })
})

describe('manga view', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="week"><ul data-chapters>
      <li data-entry data-kind="manga" data-date="2026-01-05" data-at="">
        <span data-manga-label><b data-manga-title></b></span></li>
    </ul><span data-day-count></span></div>
    <a data-next-on-air hidden><span data-next-title></span>
      <i hidden data-entry data-kind="anime" data-at="${MONDAY_AT}"
        data-href="/anime/1/x" data-title="One"></i>
      <i hidden data-entry data-kind="anime" data-at="${TUESDAY_AT}"
        data-href="/anime/2/x" data-title="Two"></i></a>`
  })

  it('keeps the count the server wrote for the day', () => {
    document
      .getElementById('week')
      ?.insertAdjacentHTML(
        'afterbegin',
        '<a data-day-tab="2026-01-05" data-count="40 most followed of 117 chapters"></a>'
      )
    paintAgenda(
      root(),
      readEntries(document.getElementById('week') as HTMLElement),
      { date: '2026-01-05', episodes: 0, chapters: 1, covers: [] },
      { day: '2026-01-05', today: '2026-01-05', now: MONDAY_AT, zone: 'UTC' }
    )
    expect(root().querySelector('[data-day-count]')?.textContent).toBe(
      '40 most followed of 117 chapters'
    )
  })

  it('counts down from the slots the card carries', () => {
    const card = root().querySelector('[data-next-on-air]') as HTMLElement
    paintNextOnAir([], MONDAY_AT - 1000, 'UTC')
    expect(card.hidden).toBe(false)
    expect(card.getAttribute('href')).toBe('/anime/1/x')
    paintNextOnAir([], MONDAY_AT + 1000, 'UTC')
    expect(card.getAttribute('href')).toBe('/anime/2/x')
    expect(card.querySelector('[data-next-title]')?.textContent).toBe('Two')
  })
})
