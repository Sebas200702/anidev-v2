/**
 * Hero image box of logo art: its own plate, leaving the other shapes alone.
 *
 * @module shared/__tests__/components/entity-logo-plate
 */
import { describe, expect, it } from 'vitest'
import {
  ENTITY_IMAGE_SHAPES,
  LOGO_ART_PLATE_CLASS,
} from '@components/entity-page/constants'

describe('logo-art hero shape', () => {
  it('is the logo box on the plate instead of the dark surface', () => {
    const { styles, ...box } = ENTITY_IMAGE_SHAPES['logo-art']
    const { styles: dark, ...logo } = ENTITY_IMAGE_SHAPES.logo
    expect(box).toEqual(logo)
    expect(styles).toContain(LOGO_ART_PLATE_CLASS)
    expect(styles).not.toContain('bg-surface')
    expect(dark).toContain('bg-surface-raised')
  })

  it('does not reach posters or portraits', () => {
    for (const shape of ['poster', 'portrait'] as const) {
      expect(ENTITY_IMAGE_SHAPES[shape].styles).not.toContain(
        LOGO_ART_PLATE_CLASS
      )
    }
  })
})
