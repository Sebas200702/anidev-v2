import { describe, expect, it } from 'vitest'
import {
  buildThemeCss,
  buildThemeTokens,
  DEFAULT_THEME,
  resolveTheme,
  THEME_PRESETS,
  type ThemeColors,
} from '@utils/theme'
import { fromOklch, toOklch } from '@utils/theme/color'

const luminance = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
const contrast = (first: string, second: string): number => {
  const [dark, light] = [luminance(first), luminance(second)].sort(
    (a, b) => a - b
  ) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

/** Text token, background token. */
const TEXT_PAIRS = [
  ['neutral-50', 'neutral-950'],
  ['neutral-300', 'neutral-950'],
  ['neutral-400', 'neutral-950'],
  ['neutral-50', 'complementary'],
  ['neutral-300', 'complementary'],
  ['brand-300', 'neutral-950'],
  ['brand-300', 'complementary'],
  ['brand-300', 'brand-950'],
  ['on-brand', 'brand-700'],
  ['on-brand', 'brand-800'],
  ['danger', 'neutral-950'],
] as const

const HUES = [0, 45, 90, 140, 200, 264, 320]
const ACCENTS = [
  '#f4c430',
  '#ff5c5c',
  '#000000',
  '#ffffff',
  '#00ff00',
  '#1a0080',
]
const EXTREMES: ThemeColors[] = HUES.flatMap((hue) =>
  ACCENTS.map((accent) => ({ hue, intensity: 100, accent }))
)

describe('theme tokens', () => {
  it('round-trips a colour through OKLCH', () => {
    for (const hex of ['#4a89ff', '#121212', '#ff8a3d']) {
      expect(fromOklch(...toOklch(hex))).toBe(hex)
    }
  })

  it('keeps every text readable in any theme, dark and light', () => {
    const failures: string[] = []
    for (const colors of [...THEME_PRESETS, ...EXTREMES]) {
      for (const scheme of ['dark', 'light'] as const) {
        const tokens = buildThemeTokens(colors, scheme)
        for (const [text, background] of TEXT_PAIRS) {
          // The stock danger red is a border and icon colour on dark.
          if (text === 'danger' && scheme === 'dark') continue
          const ratio = contrast(
            tokens[`--color-${text}`] ?? '',
            tokens[`--color-${background}`] ?? ''
          )
          if (!(ratio >= 4.5)) {
            failures.push(
              `${scheme} ${JSON.stringify(colors)} ${text}/${background} ${ratio.toFixed(2)}`
            )
          }
        }
      }
    }
    expect(failures).toEqual([])
  })
})

describe('buildThemeCss', () => {
  it('adds nothing to the stock look', () => {
    expect(buildThemeCss(DEFAULT_THEME, 'dark')).toBe('')
  })

  it('follows the system only when asked to', () => {
    const light = buildThemeCss(DEFAULT_THEME, 'light')
    expect(light).toContain(':root:root{color-scheme:light;')
    expect(light).not.toContain('@media')
    expect(buildThemeCss(DEFAULT_THEME, 'system')).toContain(
      '@media (prefers-color-scheme:light)'
    )
  })

  it('keeps what is drawn over video dark', () => {
    expect(buildThemeCss(DEFAULT_THEME, 'light')).toMatch(
      /\.on-media\{color-scheme:dark;/
    )
  })
})

describe('resolveTheme', () => {
  const custom = {
    id: 'c1',
    name: 'Lagoon',
    hue: 190,
    intensity: 60,
    accent: '#46e5d3',
  }

  it('finds a preset or a custom theme, with the accent on top', () => {
    expect(resolveTheme(undefined).id).toBe('anidev')
    const appearance = { mode: 'dark', customThemes: [custom] } as const
    expect(
      resolveTheme({ ...appearance, customThemes: [custom], themeId: 'c1' })
    ).toEqual(custom)
    expect(
      resolveTheme({
        ...appearance,
        customThemes: [custom],
        themeId: 'sakura',
        accent: '#f4c430',
      })
    ).toMatchObject({ id: 'sakura', accent: '#f4c430' })
  })

  it('falls back to the stock theme when it was deleted', () => {
    expect(
      resolveTheme({ mode: 'dark', themeId: 'gone', customThemes: [] }).id
    ).toBe('anidev')
  })
})
