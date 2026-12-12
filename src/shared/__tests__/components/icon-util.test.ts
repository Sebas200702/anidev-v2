/**
 * Unit tests for the icon sprite helpers.
 *
 * @module shared/__tests__/components/icon-util
 */
import {
  IconArrowUpRight,
  IconHeart,
  IconStarFilled,
} from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'
import {
  getSpriteIconId,
  renderIconSymbol,
  renderSpriteSymbols,
} from '@components/icon/util'

describe('getSpriteIconId', () => {
  it('names the symbol of a sprite icon after its Tabler name', () => {
    expect(getSpriteIconId(IconStarFilled)).toBe('i-star-filled')
    expect(getSpriteIconId(IconArrowUpRight)).toBe('i-arrow-up-right')
  })

  it('has no id for icons left out of the sprite', () => {
    expect(getSpriteIconId(IconHeart)).toBeUndefined()
  })
})

describe('renderIconSymbol', () => {
  it('keeps a filled icon filled', () => {
    const symbol = renderIconSymbol(IconStarFilled)
    expect(symbol).toMatch(/^<symbol id="i-star-filled" viewBox="0 0 24 24">/)
    expect(symbol).toContain('<g fill="currentColor" stroke="none">')
    expect(symbol).toContain('<path d="M8.243')
    expect(symbol.endsWith('</g></symbol>')).toBe(true)
  })

  it('lets an outline icon inherit its stroke width from the <use> svg', () => {
    const symbol = renderIconSymbol(IconArrowUpRight)
    expect(symbol).toContain(
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'
    )
    expect(symbol).not.toContain('stroke-width')
  })
})

describe('renderSpriteSymbols', () => {
  it('renders one symbol per sprite icon', () => {
    const sprite = renderSpriteSymbols()
    expect(sprite).toContain('id="i-star-filled"')
    expect(sprite.match(/<symbol /g)?.length).toBeGreaterThan(10)
  })
})
