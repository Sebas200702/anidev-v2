import { describe, expect, it } from 'vitest'
import { getBand, paintHomeBands } from '@search/components/home-bands'

describe('getBand', () => {
  it('raises every other section, never two in a row', () => {
    expect([0, 1, 2, 3, 4].map((i) => getBand(i) !== undefined)).toEqual([
      false,
      true,
      false,
      true,
      false,
    ])
  })

  it('puts the margin dither top right, then bottom right', () => {
    expect([1, 3, 5, 7].map(getBand)).toEqual(['tr', 'plain', 'br', 'plain'])
  })
})

/** Minimal block: a key, the order and display the preferences give it. */
const block = (key: string, order = 0, display = 'block') => ({
  dataset: { homeSection: key } as Record<string, string | undefined>,
  style: { order: String(order), display },
})

const paint = (blocks: ReturnType<typeof block>[]) => {
  const root = { querySelectorAll: () => blocks }
  paintHomeBands(
    root as unknown as ParentNode,
    (element) => (element as unknown as ReturnType<typeof block>).style
  )
  return blocks.map(({ dataset }) => dataset.band)
}

describe('paintHomeBands', () => {
  it('follows the visible order chosen in the preferences', () => {
    const blocks = [block('a', 1), block('b', 0), block('c', 2)]
    expect(paint(blocks)).toEqual(['tr', undefined, undefined])
  })

  it('skips hidden, continue and search blocks, and clears old marks', () => {
    const hidden = block('b', 0, 'none')
    hidden.dataset.band = 'tr'
    const blocks = [
      block('a'),
      hidden,
      block('continue'),
      block('c'),
      block('search-cta'),
    ]
    expect(paint(blocks)).toEqual([
      undefined,
      undefined,
      undefined,
      'tr',
      undefined,
    ])
  })
})
