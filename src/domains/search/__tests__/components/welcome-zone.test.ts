// @vitest-environment happy-dom
/**
 * Tests for the landing calendar in the visitor's time zone.
 *
 * @module domains/search/__tests__/components/welcome-zone
 */
import { showWelcomeZone } from '@search/components/welcome/calendar-zone'
import { beforeEach, describe, expect, it } from 'vitest'

/** Tuesday 2026-12-29 01:00 in Japan. */
const AT = Date.parse('2026-12-28T16:00:00Z')

const text = (selector: string) => document.querySelector(selector)?.textContent

describe('showWelcomeZone', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <section>
        <p data-week-zone>The whole week, with airing times in Japan time (JST).</p>
        <span data-at="${AT}" data-date="2026-12-29">01:00 JST</span>
      </section>`
  })
  const run = (zone: string) =>
    showWelcomeZone(document.querySelector('section') as HTMLElement, zone)

  it('writes the visitor hour and only then claims their zone', () => {
    run('Asia/Seoul')
    expect(text('[data-at]')).toBe('01:00')
    expect(text('[data-week-zone]')).toBe(
      'The whole week, with airing times in your time zone.'
    )
  })

  it('names the weekday when it is another day for the visitor', () => {
    run('America/Bogota')
    expect(text('[data-at]')).toBe('Mon 11:00')
  })
})
