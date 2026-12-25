/**
 * Client controller of `ThemePanel`.
 *
 * @module domains/settings/components/theme-panel/script
 */
import { dismissToast } from '@components/toaster'
import { APPEARANCE_KEY, THEME_CSS_KEY } from '@settings/constants'
import { toastChange, toastFailure } from '@settings/utils/change-toast'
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

  // The last look that was kept, to go back to.
  let kept: Appearance | undefined

  const save = async (appearance: Appearance, isSilent: boolean) => {
    const before = kept
    const isSaved = userId
      ? await savePreferences(userId, { appearance })
      : saveVisitor(appearance)
    if (!isSaved) {
      toastFailure('theme:failed', 'Could not save your theme', {
        retry: () => save(appearance, isSilent),
      })
      return
    }
    kept = appearance
    dismissToast('theme:failed')
    // Cached pages take the look of the signed-in user from the shell.
    if (userId) {
      updateCachedAppearance({
        themeCss: buildAppearanceCss(appearance),
        themeMode: appearance.mode,
      })
      invalidateCachedShell()
    }
    if (isSilent) return
    toastChange({
      id: 'theme',
      title: 'Theme saved',
      undo: before && (() => goBack(before)),
    })
  }

  const goBack = (appearance: Appearance) => {
    window.clearTimeout(timer)
    controls?.apply(appearance)
    return save(appearance, true)
  }

  form.addEventListener('submit', (event) => event.preventDefault(), {
    signal: controller.signal,
  })
  const controls = bindThemeControls({
    form,
    signal: controller.signal,
    kept: userId ? undefined : readVisitor(),
    onChange: (appearance, options) => {
      window.clearTimeout(timer)
      if (JSON.stringify(appearance) === JSON.stringify(kept)) return
      timer = window.setTimeout(
        () => void save(appearance, options?.isSilent === true),
        SAVE_DELAY_MS
      )
    },
  })
  kept = controls?.()
  return () => controller.abort()
}
