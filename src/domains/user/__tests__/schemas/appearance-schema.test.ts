import { describe, expect, it } from 'vitest'
import { appearanceSchema } from '@user/schemas/appearance-schema'

const custom = {
  id: 'c1',
  name: 'Lagoon',
  hue: 190,
  intensity: 60,
  accent: '#46E5D3',
}
const appearance = { mode: 'system', themeId: 'c1', customThemes: [custom] }

describe('appearanceSchema', () => {
  it('accepts a custom theme', () => {
    expect(appearanceSchema.parse(appearance).customThemes[0]?.accent).toBe(
      '#46e5d3'
    )
  })

  it.each([
    { ...appearance, themeId: 'c2' },
    { ...appearance, mode: 'sepia' },
    { ...appearance, accent: 'red;}body{display:none' },
    { ...appearance, customThemes: [{ ...custom, hue: '190' }] },
    { ...appearance, customThemes: [{ ...custom, id: 'anidev' }] },
    { ...appearance, customThemes: [{ ...custom, name: ' ' }] },
    { ...appearance, customThemes: Array(13).fill(custom) },
  ])('rejects %o', (value) => {
    expect(appearanceSchema.safeParse(value).success).toBe(false)
  })
})
