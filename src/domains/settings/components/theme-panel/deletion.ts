/**
 * Themes a change took away.
 *
 * @module domains/settings/components/theme-panel/deletion
 */
import { removeTheme } from '@user/components/onboarding-theme/helpers'
import type { Appearance } from '@utils/theme'

/** Themes of `before` that `after` no longer has. */
export const findDeleted = (
  before: Appearance | undefined,
  after: Appearance
) =>
  (before?.customThemes ?? [])
    .filter(({ id }) => !after.customThemes?.some((item) => item.id === id))
    .map(({ id }) => id)

/** Removes it, without undoing another theme chosen meanwhile. */
export const dropTheme = (look: Appearance, id: string): Appearance =>
  look.themeId === id
    ? removeTheme(look, id)
    : {
        ...look,
        customThemes: look.customThemes.filter((theme) => theme.id !== id),
      }
