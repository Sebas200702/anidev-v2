/**
 * @module shared/utils/theme/types
 */

/** What every token of a theme is computed from. */
export interface ThemeColors {
  /** Hue of the backgrounds, 0–360. */
  hue: number
  /** Colour in the backgrounds, 0 (grey) to 100. */
  intensity: number
  /** `#rrggbb`. */
  accent: string
}

export interface Theme extends ThemeColors {
  id: string
  name: string
}

export type ColorScheme = 'dark' | 'light'

/** `system` follows the device and `hour` is light from 7:00 to 20:00. */
export type ThemeMode = ColorScheme | 'system' | 'hour'

/** How a user wants AniDev to look. */
export interface Appearance {
  mode: ThemeMode
  /** A preset or one of `customThemes`. */
  themeId: string
  /** Replaces the accent of the theme. */
  accent?: string
  customThemes: Theme[]
}
