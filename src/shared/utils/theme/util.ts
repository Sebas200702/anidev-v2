/**
 * Turns a theme into the CSS custom properties of `styles/tokens.css`.
 *
 * @module shared/utils/theme/util
 */
import { DEFAULT_THEME, THEME_PRESETS } from './constants'
import { LIGHT_LOOK } from './light'
import { buildBrand, buildNeutrals, type Tokens } from './scales'
import type {
  Appearance,
  ColorScheme,
  Theme,
  ThemeColors,
  ThemeMode,
} from './types'

/**
 * Tokens that point at another one. A custom property is resolved where it
 * is declared, so they have to be repeated wherever the scales change.
 */
const ALIASES: Tokens = {
  '--color-surface': 'var(--color-neutral-950)',
  '--color-surface-raised': 'var(--color-complementary)',
  '--color-on-surface': 'var(--color-neutral-50)',
  '--color-on-surface-muted': 'var(--color-neutral-300)',
  '--color-on-surface-subtle': 'var(--color-neutral-400)',
  '--color-border': 'var(--color-neutral-800)',
  '--color-border-strong': 'var(--color-neutral-700)',
  '--color-focus': 'var(--color-brand-400)',
  '--color-editorial-accent': 'var(--color-brand-700)',
  '--color-editorial-muted': 'var(--color-brand-600)',
  '--color-editorial-surface': 'var(--color-surface-raised)',
  '--color-editorial-border': 'var(--color-border)',
  '--color-editorial-ink': 'var(--color-brand-300)',
  '--shadow-hard-sm': '2px 2px 0 0 var(--color-brand-700)',
  '--shadow-hard': '4px 4px 0 0 var(--color-brand-700)',
}

const FEEDBACK: Record<ColorScheme, Tokens> = {
  dark: {
    '--color-success': '#7fb069',
    '--color-warning': '#f4d35e',
    '--color-danger': '#cd4631',
    '--color-danger-soft': '#ff8d7a',
    '--color-white': '#ffffff',
    '--color-black': '#000000',
  },
  light: {
    '--color-success': '#2b6b2f',
    '--color-warning': '#8f5600',
    '--color-danger': '#b71c1c',
    '--color-danger-soft': '#b71c1c',
    '--color-white': '#000000',
    '--color-black': '#ffffff',
  },
}

/** Every token of a theme in one colour scheme. */
export const buildThemeTokens = (
  colors: ThemeColors,
  scheme: ColorScheme
): Tokens => ({
  ...buildNeutrals(colors, scheme),
  ...buildBrand(colors.accent, scheme),
  ...FEEDBACK[scheme],
})

/** Doubled to win over `tokens.css` whatever the order of the style sheets. */
const ROOT = ':root:root'

const toRule = (selector: string, colors: ThemeColors, scheme: ColorScheme) => {
  const tokens = {
    ...buildThemeTokens(colors, scheme),
    ...ALIASES,
    ...(scheme === 'light' ? LIGHT_LOOK : {}),
  }
  const body = Object.entries(tokens).map(([name, value]) => `${name}:${value}`)
  return `${selector}{color-scheme:${scheme};${body.join(';')}}`
}

const isStock = ({ hue, intensity, accent }: ThemeColors) =>
  (hue === DEFAULT_THEME.hue || intensity === 0) &&
  intensity === DEFAULT_THEME.intensity &&
  accent.toLowerCase() === DEFAULT_THEME.accent

/**
 * Builds the style sheet that overrides the stock tokens.
 *
 * @remarks
 * `.on-media` marks what is drawn over video and photographs: it stays dark.
 * @returns CSS, or an empty string for the stock dark theme
 */
export const buildThemeCss = (colors: ThemeColors, mode: ThemeMode): string => {
  if (mode === 'dark') {
    return isStock(colors) ? '' : toRule(ROOT, colors, 'dark')
  }
  const light = toRule(ROOT, colors, 'light')
  if (mode === 'hour') {
    // The boot script of the settings writes `data-daytime`.
    const day = `${ROOT}[data-daytime='day']`
    const darkBase = toRule(ROOT, colors, 'dark')
    const dayRule = toRule(day, colors, 'light')
    const dayMedia = toRule(`${day} .on-media`, colors, 'dark')
    return `${darkBase}${dayRule}${dayMedia}.on-media{color:var(--color-on-surface)}`
  }
  const overMedia = `${toRule('.on-media', colors, 'dark')}.on-media{color:var(--color-on-surface)}`
  return mode === 'light'
    ? light + overMedia
    : `${toRule(ROOT, colors, 'dark')}@media (prefers-color-scheme:light){${light}${overMedia}}`
}

/** Finds the chosen theme and puts the chosen accent on it. */
export const resolveTheme = (appearance: Appearance | undefined): Theme => {
  const theme =
    [...THEME_PRESETS, ...(appearance?.customThemes ?? [])].find(
      ({ id }) => id === appearance?.themeId
    ) ?? DEFAULT_THEME
  return appearance?.accent ? { ...theme, accent: appearance.accent } : theme
}

/** CSS of a user's choice; empty for the stock look. */
export const buildAppearanceCss = (appearance: Appearance | undefined) =>
  appearance ? buildThemeCss(resolveTheme(appearance), appearance.mode) : ''
