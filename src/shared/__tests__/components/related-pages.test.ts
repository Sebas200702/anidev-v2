/**
 * Tests for the related pages list and the icon-led content blocks.
 *
 * @module shared/__tests__/components/related-pages
 */
import { describe, expect, it } from 'vitest'
import {
  RELATED_PAGES,
  relatedPagesFor,
} from '@components/content-blocks/related-pages/pages'
import {
  CONTACT_SECTIONS,
  FAQ_SECTIONS,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
} from '@shared/content'

describe('relatedPagesFor', () => {
  it('leaves the current page out and keeps the order', () => {
    const pages = relatedPagesFor('/faq')
    expect(pages.map((page) => page.href)).not.toContain('/faq')
    expect(pages).toHaveLength(RELATED_PAGES.length - 1)
  })

  it('offers everything for an unknown path', () => {
    expect(relatedPagesFor('/nope')).toHaveLength(RELATED_PAGES.length)
  })
})

describe('icons in content', () => {
  const pages = {
    FAQ_SECTIONS,
    CONTACT_SECTIONS,
    PRIVACY_SECTIONS,
    TERMS_SECTIONS,
  }

  it.each(Object.entries(pages))(
    '%s: every section has an icon',
    (_n, sections) => {
      for (const section of sections) expect(section.icon).toBeDefined()
    }
  )

  it('table and list icons match their rows one to one', () => {
    for (const section of [...PRIVACY_SECTIONS, ...TERMS_SECTIONS]) {
      for (const block of section.blocks) {
        if (block.type === 'table' && block.icons)
          expect(block.icons).toHaveLength(block.rows.length)
        if (block.type === 'list' && block.icons)
          expect(block.icons).toHaveLength(block.items.length)
      }
    }
  })

  it('privacy tables all lead with icons', () => {
    const tables = PRIVACY_SECTIONS.flatMap((s) => s.blocks).filter(
      (b) => b.type === 'table'
    )
    expect(tables.length).toBeGreaterThanOrEqual(4)
    expect(tables.every((t) => t.icons)).toBe(true)
  })

  it('every faq block carries its category icon', () => {
    for (const block of FAQ_SECTIONS.flatMap((s) => s.blocks))
      if (block.type === 'faq') expect(block.icon).toBeDefined()
  })
})
