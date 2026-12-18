/**
 * Client controller of `ThemePanel`.
 *
 * @module domains/settings/components/theme-panel/script
 */
import { announce } from '@settings/components/settings-page/script'
import { APPEARANCE_KEY, THEME_CSS_KEY } from '@settings/constants'
import { savePreferences } from '@user/components/onboarding-step/script'
import { bindThemeControls } from '@user/components/onboarding-theme/controls'
import {
  invalidateCachedShell,
  updateCachedAppearance,
} from '@utils/client-session'
import { type Appearance, buildAppearanceCss } from '@utils/theme'

/** The colour field fires with every move of the pointer. */
const SAVE_DELAY_MS = 500

const readVisitor = (): Appearance | undefined => {
  try {
    return JSON.parse(localStorage.getItem(APPEARANCE_KEY) ?? '') ?? undefined
  } catch {
    return undefined
  }
}

const saveVisitor = (appearance: Appearance): boolean => {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance))
    localStorage.setItem(THEME_CSS_KEY, buildAppearanceCss(appearance))
    return true
  } catch {
    return false
  }
}

/**
 * Wires the panel.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initThemePanel = (): (() => void) | undefined => {
  const form = document.querySelector<HTMLFormElement>('[data-theme-panel]')
  if (!form) return
  const controller = new AbortController()
  const { userId } = form.dataset
  let timer: number | undefined

  const save = async (appearance: Appearance) => {
    const isSaved = userId
      ? await savePreferences(userId, { appearance })
      : saveVisitor(appearance)
    // Cached pages take the look of the signed-in user from the shell.
    if (userId && isSaved) {
      updateCachedAppearance({
        themeCss: buildAppearanceCss(appearance),
        themeMode: appearance.mode,
      })
      invalidateCachedShell()
    }
    announce(isSaved ? 'Saved' : 'Could not save it')
  }

  form.addEventListener('submit', (event) => event.preventDefault(), {
    signal: controller.signal,
  })
  bindThemeControls({
    form,
    signal: controller.signal,
    kept: userId ? undefined : readVisitor(),
    onChange: (appearance) => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void save(appearance), SAVE_DELAY_MS)
    },
  })
  return () => controller.abort()
}
