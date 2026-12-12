import { describe, expect, it } from 'vitest'
import { createStillCache } from '@player/filters/still-cache'

describe('createStillCache', () => {
  it('returns what was stored for the same page and settings key', () => {
    const cache = createStillCache<string>(2)
    cache.set('p1', 'k', 'one')
    expect(cache.get('p1', 'k')).toBe('one')
    expect(cache.get('p1', 'other')).toBeUndefined()
  })

  it('evicts the least recently used entry', () => {
    const cache = createStillCache<string>(2)
    cache.set('p1', 'k', 'one')
    cache.set('p2', 'k', 'two')
    cache.get('p1', 'k')
    cache.set('p3', 'k', 'three')
    expect(cache.get('p2', 'k')).toBeUndefined()
    expect(cache.get('p1', 'k')).toBe('one')
  })

  it('calls the release hook on eviction and clear', () => {
    const released: string[] = []
    const cache = createStillCache<string>(1, (value) => released.push(value))
    cache.set('p1', 'k', 'one')
    cache.set('p2', 'k', 'two')
    cache.clear()
    expect(released).toEqual(['one', 'two'])
  })
})
