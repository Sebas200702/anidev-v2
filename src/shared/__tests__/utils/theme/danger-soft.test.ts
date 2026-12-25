/**
 * Danger drawn as text or icon reads on light surfaces too.
 *
 * @module shared/__tests__/utils/theme/danger-soft
 */
import { buildThemeTokens, resolveTheme } from '@utils/theme/util'
import { describe, expect, it } from 'vitest'

/** WCAG relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('light scheme', () => {
  it('keeps danger text at 4.5:1 on a light surface', () => {
    const tokens = buildThemeTokens(resolveTheme(undefined), 'light')
    const ink = tokens['--color-danger-soft']
    expect(ink).toBeDefined()
    // The darkest light surface is about #e8e8e8.
    const ratio = (luminance('#e8e8e8') + 0.05) / (luminance(ink) + 0.05)
    expect(ratio).toBeGreaterThanOrEqual(4.5)
  })
})
