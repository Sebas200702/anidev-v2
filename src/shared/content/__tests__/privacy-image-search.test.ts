/**
 * The privacy page explains the image-search contributor.
 *
 * @module shared/content/__tests__/privacy-image-search
 */
import { describe, expect, it } from 'vitest'
import { PRIVACY_SECTIONS } from '@shared/content/privacy'

describe('privacy: help improve image search', () => {
  const section = PRIVACY_SECTIONS.find((s) => s.id === 'image-search')
  const text = JSON.stringify(section)

  it('has its own section', () => {
    expect(section).toBeDefined()
  })
  it('says what is computed, sent, and how to turn it off', () => {
    expect(text).toContain('fingerprints')
    expect(text).toContain('no images')
    expect(text).toContain('hashed')
    expect(text).toContain('Help improve image search')
  })
  it('says an image search may go to third-party AI services', () => {
    expect(text).toContain('third-party AI services')
    expect(text).toContain('improve their models')
  })
  it('lists the retention of fingerprints', () => {
    expect(JSON.stringify(PRIVACY_SECTIONS)).toContain(
      'Image-search fingerprints'
    )
  })
  it('describes the AI services with the search, not the contributor', () => {
    const blocks = section?.blocks ?? []
    const at = (needle: string) =>
      blocks.findIndex((block) => JSON.stringify(block).includes(needle))
    expect(at('Searching by image')).toBeGreaterThanOrEqual(0)
    expect(at('third-party AI services')).toBeGreaterThan(
      at('Searching by image')
    )
    expect(at('third-party AI services')).toBeLessThan(
      at('Help improve image search')
    )
  })
  it('lists the AI services as a third party, with examples', () => {
    const sharing = PRIVACY_SECTIONS.find((s) => s.id === 'sharing')
    const table = sharing?.blocks.find((block) => block.type === 'table')
    const row = table?.rows.find((cells) => cells[0].includes('AI services'))
    expect(row?.join(' ')).toContain('for example')
    expect(table?.icons).toHaveLength(table?.rows.length ?? 0)
  })
  it('lists trace.moe and AnimeTrace as third parties', () => {
    const sharing = PRIVACY_SECTIONS.find((s) => s.id === 'sharing')
    const text = JSON.stringify(sharing)
    expect(text).toContain('trace.moe')
    expect(text).toContain('AnimeTrace')
  })
})
