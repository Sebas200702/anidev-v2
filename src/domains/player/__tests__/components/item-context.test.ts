/**
 * Unit tests for the item context block and its icon meta list helpers.
 *
 * @module domains/player/__tests__/components/item-context
 */
import {
  getArtworkFrame,
  getNavFallback,
  getItemDescription,
} from '@player/components/item-context/helpers'
import { META_ICONS } from '@player/components/meta-list/constants'
import { resolveMetaItems } from '@player/components/meta-list/helpers'
import { describe, expect, it } from 'vitest'

describe('getArtworkFrame', () => {
  it('draws episodes and trailers 16:9', () => {
    expect(getArtworkFrame('video')).toMatchObject({ width: 240, height: 135 })
  })

  it('draws songs square', () => {
    expect(getArtworkFrame('square')).toMatchObject({ width: 136, height: 136 })
  })

  it('draws manga pages portrait', () => {
    expect(getArtworkFrame('page')).toMatchObject({ width: 136, height: 193 })
  })
})

describe('getItemDescription', () => {
  it('keeps a real description, trimmed', () => {
    expect(getItemDescription('  A sworn enemy.  ', 'episode')).toEqual({
      text: 'A sworn enemy.',
      isEmpty: false,
    })
  })

  it.each([
    [undefined, 'episode', 'This episode has no description yet.'],
    ['   ', 'song', 'This song has no description yet.'],
    [null, 'chapter', 'This chapter has no description yet.'],
  ] as const)('falls back for %s on a %s', (text, kind, copy) => {
    expect(getItemDescription(text, kind)).toEqual({
      text: copy,
      isEmpty: true,
    })
  })
})

describe('resolveMetaItems', () => {
  it('maps icon keys to Tabler components and drops empty labels', () => {
    const items = resolveMetaItems([
      { icon: 'calendar', label: '20 Oct 2023' },
      { icon: 'clock', label: '' },
      { icon: 'star', label: '9.24', tone: 'accent' },
    ])
    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      Icon: META_ICONS.calendar,
      label: '20 Oct 2023',
    })
    expect(items[1].toneClass).toContain('text-editorial-ink')
  })

  it('gives the default tone a neutral ink', () => {
    const [item] = resolveMetaItems([{ icon: 'tv', label: 'TV · 28 eps' }])
    expect(item.toneClass).toContain('text-neutral-200')
  })
})

describe('getNavFallback', () => {
  it.each([
    ['episode', 'previous', 'This is the first episode'],
    ['episode', 'next', 'This is the last episode'],
    ['song', 'previous', 'This is the first song in the queue'],
    ['chapter', 'next', 'This is the last chapter'],
  ] as const)('%s %s reads "%s"', (kind, side, copy) => {
    expect(getNavFallback(kind, side)).toBe(copy)
  })
})
