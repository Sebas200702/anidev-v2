import { describe, expect, it } from 'vitest'
import { getScrollTopState } from '@components/scroll-top/state'

const view = { clientHeight: 800, scrollHeight: 4000 }

describe('getScrollTopState', () => {
  it('is hidden within the first viewport', () => {
    expect(getScrollTopState({ ...view, scrollTop: 800 }).visible).toBe(false)
  })

  it('shows once scrolled past one viewport', () => {
    expect(getScrollTopState({ ...view, scrollTop: 801 }).visible).toBe(true)
  })

  it('reports reading progress as a 0..1 ratio of the scroll range', () => {
    expect(getScrollTopState({ ...view, scrollTop: 1600 }).progress).toBe(0.5)
    expect(getScrollTopState({ ...view, scrollTop: 3200 }).progress).toBe(1)
  })

  it('clamps overscroll bounce', () => {
    expect(getScrollTopState({ ...view, scrollTop: -40 }).progress).toBe(0)
    expect(getScrollTopState({ ...view, scrollTop: 3400 }).progress).toBe(1)
  })

  it('never shows on a page that does not scroll', () => {
    const state = getScrollTopState({
      clientHeight: 800,
      scrollHeight: 800,
      scrollTop: 0,
    })
    expect(state).toEqual({ visible: false, progress: 0 })
  })
})
