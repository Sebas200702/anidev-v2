/**
 * Opening the calendar scrolls the day strip to the selected day, never the
 * page.
 *
 * @module domains/anime/__tests__/components/calendar-week-strip
 */
import { describe, expect, it, vi } from 'vitest'
import { showSelectedDay } from '@anime/components/calendar-week/client/tabs'

const box = (right: number) => () => ({ right }) as DOMRect

describe('showSelectedDay', () => {
  it('moves only the strip, ending on the selected tab', () => {
    const strip = { scrollLeft: 10, getBoundingClientRect: box(374) }
    const tab = {
      closest: () => strip,
      getBoundingClientRect: box(570),
      scrollIntoView: vi.fn(),
    }
    showSelectedDay({ querySelector: () => tab } as unknown as HTMLElement)

    expect(strip.scrollLeft).toBe(206)
    expect(tab.scrollIntoView).not.toHaveBeenCalled()
  })

  it('does nothing without a selected tab', () => {
    const root = { querySelector: () => null } as unknown as HTMLElement
    expect(() => showSelectedDay(root)).not.toThrow()
  })
})
