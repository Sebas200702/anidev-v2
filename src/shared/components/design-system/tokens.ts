/**
 * Reads the values the design-system page documents from the token sheet, so
 * its labels and ratios cannot drift from the styles.
 *
 * @module shared/components/design-system/tokens
 */

/** One step of a colour scale. */
export interface RampStep {
  step: number
  hex: string
}

/** The hex value of one token (`color-success`), or an empty string. */
export const readToken = (css: string, name: string): string =>
  new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)?.[1] ?? ''

/** A scale from 50 to 950, as `--brand-*` or `--color-neutral-*` declare it. */
export const readRamp = (css: string, name: 'brand' | 'neutral'): RampStep[] =>
  [
    ...css.matchAll(
      new RegExp(`--(?:color-)?${name}-(\\d+):\\s*(#[0-9a-fA-F]{6})`, 'g')
    ),
  ]
    .map((match) => ({ step: Number(match[1]), hex: match[2] ?? '' }))
    .sort((a, b) => a.step - b.step)

const luminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two hex colours, as printed (`17.33`). */
export const contrast = (first: string, second: string): string => {
  const [low = 0, high = 0] = [luminance(first), luminance(second)].sort(
    (a, b) => a - b
  )
  return ((high + 0.05) / (low + 0.05)).toFixed(2)
}

/** Id of the radio that picks an accent. */
export const accentId = (name: string): string =>
  `ds-accent-${name.toLowerCase()}`

/**
 * One rule per accent: while its radio is checked, the brand tokens of the
 * page are that accent's. No script needed.
 */
export const accentCss = (
  accents: readonly { name: string; color: string }[],
  build: (color: string) => Record<string, string>
): string =>
  accents
    .map(({ name, color }) => {
      const tokens = Object.entries(build(color))
        .map(([token, value]) => `${token}:${value}`)
        .join(';')
      return `:root:has(#${accentId(name)}:checked){${tokens}}`
    })
    .join('')
