// @vitest-environment happy-dom
import { localizeTvCalendar } from '@tv/calendar/script'
import { beforeEach, describe, expect, it } from 'vitest'

const card = (at: number, note = 'Episode 3') =>
  `<a data-tv-card data-tv-at="${at}" data-tv-note="${note}"><span data-tv-meta></span></a>`
const day = (date: string, cards = '') =>
  `<section data-tv-day="${date}"><div data-tv-track>${cards}</div></section>`

describe('tv calendar in the zone of the viewer', () => {
  beforeEach(() => {
    // 00:30 on Saturday 2 in Japan is Friday 1 in Bogota.
    document.body.innerHTML =
      day('2027-01-01') +
      day('2027-01-02', card(Date.UTC(2027, 0, 1, 15, 30))) +
      day('2027-01-03')
  })

  it('moves a card to its day and writes its hour', () => {
    localizeTvCalendar(Date.UTC(2027, 0, 1, 12), {
      timeZone: 'America/Bogota',
    } as never)
    const friday = document.querySelector('[data-tv-day="2027-01-01"]')
    expect(friday?.textContent).toBe('10:30 · Episode 3')
    expect((friday as HTMLElement).hidden).toBe(false)
    expect(
      document.querySelector<HTMLElement>('[data-tv-day="2027-01-02"]')?.hidden
    ).toBe(true)
  })

  it('keeps the focus on a card after moving them', () => {
    document
      .querySelector<HTMLElement>('[data-tv-card]')
      ?.setAttribute('tabindex', '0')
    document.querySelector<HTMLElement>('[data-tv-card]')?.focus()
    localizeTvCalendar(Date.UTC(2027, 0, 1, 12), {
      timeZone: 'America/Bogota',
    } as never)
    expect(document.activeElement?.matches('[data-tv-card]')).toBe(true)
  })

  it('drops a card of a day that is not shown', () => {
    document.querySelector('[data-tv-day="2027-01-01"]')?.remove()
    localizeTvCalendar(Date.UTC(2027, 0, 1, 12), {
      timeZone: 'America/Bogota',
    } as never)
    expect(document.querySelector('[data-tv-card]')).toBeNull()
  })
})
