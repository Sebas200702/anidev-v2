// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dateName,
  showTodayChapters,
} from '@manga/components/manga-landing/today-chapters'

vi.mock('@anime/components/calendar-zone/zone', () => ({
  viewerZone: () => 'America/Bogota',
}))

/** 2026-12-26 in Bogota, 2026-12-27 in UTC. */
const NOW = Date.parse('2026-12-27T02:00:00Z')

const card = (date: string) =>
  `<li data-date="${date}" data-chapter="Ch 3" data-total="40">
    <p data-card-part="meta">Ch 3 · date</p></li>`

beforeEach(() => {
  document.body.innerHTML = `<div data-today-chapters><section>
    <h2 id="today-chapters">Today’s chapters</h2><p class="section-tally"></p>
    <ul>${card('2026-12-27')}${card('2026-12-26')}${card('2026-12-25')}</ul>
    </section></div>`
})

describe('dateName', () => {
  it('names today and yesterday, else the date', () => {
    expect(dateName('2026-12-26', '2026-12-26')).toBe('Today')
    expect(dateName('2026-12-25', '2026-12-26')).toBe('Yesterday')
    expect(dateName('2026-12-20', '2026-12-26')).toBe('20 Dec')
  })
})

describe('showTodayChapters', () => {
  it("shows the chapters of the viewer's date", () => {
    showTodayChapters(NOW)

    const rows = [...document.querySelectorAll('li')]
    expect(rows.map((row) => row.hidden)).toEqual([true, false, true])
    expect(rows[1].textContent?.trim()).toBe('Ch 3 · Today')
    expect(document.querySelector('.section-tally')?.textContent).toBe(
      '40 manga'
    )
  })

  it('falls back to the last date before it and says so', () => {
    showTodayChapters(NOW + 5 * 86_400_000)

    const rows = [...document.querySelectorAll('li')]
    expect(rows.map((row) => row.hidden)).toEqual([false, true, true])
    expect(rows[0].textContent?.trim()).toBe('Ch 3 · 27 Dec')
    expect(document.querySelector('h2')?.firstChild?.textContent).toBe(
      'Latest chapters'
    )
  })
})
