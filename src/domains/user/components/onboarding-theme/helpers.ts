/**
 * Pure changes to the chosen look.
 *
 * @module domains/user/components/onboarding-theme/helpers
 */
import {
  type Appearance,
  buildThemeTokens,
  type ColorScheme,
  DEFAULT_THEME,
  type Theme,
  type ThemeColors,
} from '@utils/theme'

const UNNAMED = 'My theme'

/** A theme brings its own accent, so the one chosen before is dropped. */
export const pickTheme = (
  { accent: _, ...appearance }: Appearance,
  themeId: string
): Appearance => ({ ...appearance, themeId })

export const pickAccent = (
  appearance: Appearance,
  accent: string
): Appearance => ({ ...appearance, accent })

/**
 * Adds the draft, or replaces the theme it was opened from, and chooses it.
 *
 * @param newId - Id for a draft that has none yet
 */
export const saveTheme = (
  appearance: Appearance,
  draft: Theme,
  newId: string
): Appearance => {
  const theme = {
    ...draft,
    id: draft.id || newId,
    name: draft.name.trim() || UNNAMED,
  }
  const { customThemes } = appearance
  return {
    ...pickTheme(appearance, theme.id),
    customThemes: draft.id
      ? customThemes.map((item) => (item.id === theme.id ? theme : item))
      : [...customThemes, theme],
  }
}

export const removeTheme = (
  appearance: Appearance,
  id: string
): Appearance => ({
  ...pickTheme(appearance, DEFAULT_THEME.id),
  customThemes: appearance.customThemes.filter((theme) => theme.id !== id),
})

/**
 * Puts a removed theme back where it was, active again when it was and
 * nothing else was chosen since.
 */
export const restoreTheme = (
  current: Appearance,
  before: Appearance,
  id: string
): Appearance => {
  const index = before.customThemes.findIndex((theme) => theme.id === id)
  const theme = before.customThemes[index]
  if (!theme || current.customThemes.some((item) => item.id === id)) {
    return current
  }
  const customThemes = [...current.customThemes]
  customThemes.splice(index, 0, theme)
  const next = { ...current, customThemes }
  const isUntouched = current.themeId === DEFAULT_THEME.id && !current.accent
  if (before.themeId !== id || !isUntouched) return next
  const active = pickTheme(next, id)
  return before.accent ? pickAccent(active, before.accent) : active
}

/** Half background, half accent. */
export const getThemeSwatch = (
  colors: ThemeColors,
  scheme: ColorScheme
): string => {
  const tokens = buildThemeTokens(colors, scheme)
  return `linear-gradient(90deg, ${tokens['--color-neutral-950']} 50%, ${tokens['--color-brand-500']} 50%)`
}
