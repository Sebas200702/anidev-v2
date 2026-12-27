import { describe, expect, it } from 'vitest'
import {
  getTabScrollLeft,
  revealActiveTab,
  TAB_PEEK,
} from '@components/entity-page/tab-scroll'

/** A 350px bar with 700px of tabs. */
const bar = { scrollLeft: 0, viewWidth: 350, contentWidth: 700 }

describe('getTabScrollLeft', () => {
  it('shows a hidden tab and part of the next one', () => {
    expect(getTabScrollLeft({ ...bar, tabLeft: 400, tabWidth: 100 })).toBe(
      500 + TAB_PEEK - 350
    )
  })

  it('scrolls back far enough to show part of the previous tab', () => {
    expect(
      getTabScrollLeft({ ...bar, scrollLeft: 350, tabLeft: 200, tabWidth: 90 })
    ).toBe(200 - TAB_PEEK)
  })

  it('stops at the ends of the bar', () => {
    expect(getTabScrollLeft({ ...bar, tabLeft: 600, tabWidth: 100 })).toBe(350)
    expect(
      getTabScrollLeft({ ...bar, scrollLeft: 200, tabLeft: 0, tabWidth: 90 })
    ).toBe(0)
  })

  it('does not move for a tab already in view', () => {
    expect(
      getTabScrollLeft({ ...bar, scrollLeft: 40, tabLeft: 100, tabWidth: 90 })
    ).toBe(40)
  })

  it('does not move when every tab fits', () => {
    expect(
      getTabScrollLeft({
        ...bar,
        contentWidth: 350,
        tabLeft: 300,
        tabWidth: 50,
      })
    ).toBe(0)
  })

  it('shows the start of a tab wider than the room for it', () => {
    expect(getTabScrollLeft({ ...bar, tabLeft: 200, tabWidth: 340 })).toBe(
      200 - TAB_PEEK
    )
  })
})

describe('revealActiveTab', () => {
  const list = (active: { left: number; width: number } | null) => ({
    scrollLeft: 100,
    clientWidth: 350,
    scrollWidth: 700,
    getBoundingClientRect: () => ({ left: 16 }),
    querySelector: () =>
      active && {
        getBoundingClientRect: () => ({
          // On screen: content position minus the current scroll.
          left: 16 + active.left - 100,
          width: active.width,
        }),
      },
  })

  it('sets only the scroll of the bar', () => {
    const element = list({ left: 500, width: 100 })

    revealActiveTab(element as unknown as HTMLElement)

    expect(element.scrollLeft).toBe(600 + TAB_PEEK - 350)
  })

  it('leaves a bar without an active tab alone', () => {
    const element = list(null)

    revealActiveTab(element as unknown as HTMLElement)

    expect(element.scrollLeft).toBe(100)
  })
})
