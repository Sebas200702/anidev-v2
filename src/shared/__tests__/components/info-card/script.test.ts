import { describe, expect, it } from 'vitest'
import { syncScroller } from '@components/info-card/scroll'

const make = (scrollHeight: number, clientHeight: number, scrollTop = 0) => {
  const attrs = new Set<string>()
  const box = {
    toggleAttribute: (name: string, on: boolean) => {
      if (on) attrs.add(name)
      else attrs.delete(name)
      return on
    },
  }
  const scroller = { scrollHeight, clientHeight, scrollTop, tabIndex: 0 }
  syncScroller(box, scroller)
  return { attrs, scroller }
}

describe('information card scroll state', () => {
  it('fades the foot while content is left and keeps the scroll focusable', () => {
    const { attrs, scroller } = make(900, 400)
    expect(attrs.has('data-cut')).toBe(true)
    expect(scroller.tabIndex).toBe(0)
  })

  it('drops the fade at the end of the scroll', () => {
    expect(make(900, 400, 500).attrs.has('data-cut')).toBe(false)
  })

  it('leaves no tab stop when everything fits', () => {
    const { attrs, scroller } = make(300, 300)
    expect(attrs.has('data-cut')).toBe(false)
    expect(scroller.tabIndex).toBe(-1)
  })
})
