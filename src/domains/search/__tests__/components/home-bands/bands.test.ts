/**
 * The raised band of the home and the blocks that follow a section.
 *
 * @module domains/search/__tests__/components/home-bands
 */
import { describe, expect, it } from 'vitest'
import { followHomeOrder, getBand } from '@search/components/home-bands'

describe('getBand', () => {
  it('raises Trending now and nothing else', () => {
    const keys = ['shelf-manga', 'spotlight', 'banner', 'discord', 'continue']

    expect(getBand('dossier')).toBe('tr')
    expect(keys.map(getBand)).toEqual(keys.map(() => undefined))
  })
})

/** A keyed section, or (without a key) a block that follows the one before. */
const block = (key: string | undefined, order = 0) => {
  const style = { order: order ? String(order) : '' }
  return {
    dataset: (key ? { homeSection: key } : {}) as Record<string, string>,
    hidden: false,
    style,
    previousElementSibling: null as unknown,
  }
}

const follow = (blocks: ReturnType<typeof block>[]) => {
  blocks.forEach((item, index) => {
    item.previousElementSibling = blocks[index - 1] ?? null
  })
  const followers = blocks.filter(({ dataset }) => !dataset.homeSection)
  const sections = blocks.filter(({ dataset }) => dataset.homeSection)
  followHomeOrder(
    {
      querySelectorAll: (selector: string) =>
        selector.includes('follows') ? followers : sections,
    } as unknown as ParentNode,
    (element) => (element as unknown as ReturnType<typeof block>).style
  )
  return followers
}

describe('followHomeOrder', () => {
  it('takes the order of the section before it', () => {
    const [discord] = follow([block('banner', 5), block(undefined)])

    expect(discord.style.order).toBe('5')
    expect(discord.hidden).toBe(false)
  })

  it('keeps the server order while nothing was moved', () => {
    const [discord] = follow([block('banner'), block(undefined)])

    expect(discord.style.order).toBe('')
  })

  it('drops the divider once the sections were moved', () => {
    const divider = block(undefined)
    divider.dataset.homeDivider = ''
    const [moved] = follow([block('dossier', 2), divider])

    expect(moved.hidden).toBe(true)
  })
})
