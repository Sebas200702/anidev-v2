// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { showAiringNext } from '@anime/components/anime-landing/airing-next'

vi.mock('@anime/components/calendar-zone/zone', () => ({
  viewerZone: () => 'America/Bogota',
}))

/** Saturday 2026-12-26 07:00 in Bogota. */
const NOW = Date.parse('2026-12-26T12:00:00Z')

const AIRS = [
  '2026-12-26T11:00:00Z',
  '2026-12-26T13:00:00Z',
  '2026-12-26T14:00:00Z',
  '2026-12-26T15:00:00Z',
  '2026-12-27T04:00:00Z',
  '2026-12-27T06:00:00Z',
  '2026-12-28T15:00:00Z',
  '2026-12-28T16:00:00Z',
]

const rows = () => [...document.querySelectorAll<HTMLElement>('li')]
const text = (selector: string, root: ParentNode = document) =>
  root.querySelector(selector)?.textContent

beforeEach(() => {
  const items = AIRS.map(
    (at, index) =>
      `<li data-at="${Date.parse(at)}" ${index < 6 ? '' : 'hidden'}>
        <time>00:00</time><small data-airing-day></small></li>`
  ).join('')
  document.body.innerHTML = `<section data-airing-next>
    <p data-airing-zone>Times in Japan time (JST)</p>
    <ol>${items}</ol>
    <p data-airing-empty hidden>No upcoming episode is known.</p></section>`
})

describe('showAiringNext', () => {
  it('shows the next six of a stale page', () => {
    showAiringNext(NOW)

    expect(rows().map((row) => row.hidden)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ])
  })

  it("writes times and days in the viewer's zone", () => {
    showAiringNext(NOW)

    const seen = rows()
      .slice(1, 7)
      .map((row) => `${text('time', row)} ${text('[data-airing-day]', row)}`)
    expect(seen).toEqual([
      '08:00 Today',
      '09:00 Today',
      '10:00 Today',
      '23:00 Today',
      '01:00 Tomorrow',
      '10:00 Mon',
    ])
    expect(text('[data-airing-zone]')).toBe(
      'Times in your time zone: Bogota, UTC−5'
    )
  })

  it('says so when nothing is left to air', () => {
    showAiringNext(Date.parse('2027-01-01T00:00:00Z'))

    expect(rows().every((row) => row.hidden)).toBe(true)
    expect(document.querySelector('ol')?.hidden).toBe(true)
    expect(
      document.querySelector<HTMLElement>('[data-airing-empty]')?.hidden
    ).toBe(false)
  })
})
