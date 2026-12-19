/**
 * Unit tests for the dock item codec.
 *
 * @module domains/player/__tests__/utils/dock-item
 */
import { parseDockItem, serializeDockItem } from '@player/utils/dock-item'
import { describe, expect, it } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

describe('dock item codec', () => {
  it('round-trips an item', () => {
    const item = makeItem('a')
    expect(parseDockItem(serializeDockItem(item))).toEqual(item)
  })

  it('escapes characters that could close an HTML attribute context', () => {
    const json = serializeDockItem({ ...makeItem('a'), title: '</script><b>' })
    expect(json).not.toContain('<')
    expect(parseDockItem(json)?.title).toBe('</script><b>')
  })

  it.each([
    ['not json', '{oops'],
    ['an array', '[]'],
    ['an unknown kind', '{"uid":"a","kind":"radio"}'],
    [
      'a missing payload',
      '{"uid":"a","kind":"music","resourceId":"m:1","title":"t"}',
    ],
  ])('rejects %s', (_label, raw) => {
    expect(parseDockItem(raw)).toBeNull()
  })

  it('rejects null and empty input', () => {
    expect(parseDockItem(null)).toBeNull()
    expect(parseDockItem('')).toBeNull()
  })
})
