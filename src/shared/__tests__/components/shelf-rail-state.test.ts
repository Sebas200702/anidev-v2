import { describe, expect, it } from 'vitest'
import { getRailState } from '@components/shelf-rail/util'

const track = { scrollWidth: 1000, clientWidth: 400 }

describe('getRailState', () => {
  it('marks the start with no progress', () => {
    expect(getRailState({ ...track, scrollLeft: 0 })).toEqual({
      progress: 0,
      atStart: true,
      atEnd: false,
    })
  })

  it('measures the way through the track', () => {
    expect(getRailState({ ...track, scrollLeft: 300 }).progress).toBe(0.5)
  })

  it('treats a subpixel short of the end as the end', () => {
    expect(getRailState({ ...track, scrollLeft: 599.4 })).toEqual({
      progress: 1,
      atStart: false,
      atEnd: true,
    })
  })

  it('has nowhere to go when everything fits', () => {
    expect(
      getRailState({ scrollWidth: 400, clientWidth: 400, scrollLeft: 0 })
    ).toEqual({ progress: 0, atStart: true, atEnd: true })
  })
})
