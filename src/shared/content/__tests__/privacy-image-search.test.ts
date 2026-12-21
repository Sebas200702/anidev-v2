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
  it('lists the retention of fingerprints', () => {
    expect(JSON.stringify(PRIVACY_SECTIONS)).toContain(
      'Image-search fingerprints'
    )
  })
})
