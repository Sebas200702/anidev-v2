/**
 * Client controller of `OnboardingTheme`.
 *
 * @module domains/user/components/onboarding-theme/script
 */
import {
  bindOnboardingForm,
  findOnboardingForm,
} from '@user/components/onboarding-step/script'
import {
  invalidateCachedShell,
  updateCachedAppearance,
} from '@utils/client-session'
import { createDraft } from '@utils/form-draft'
import { type Appearance, buildThemeCss, resolveTheme } from '@utils/theme'
import { bindThemeControls } from './controls'

/**
 * Wires the theme step on the page.
 *
 * @returns A disposer, or `undefined` when the page has no such step
 */
export const initOnboardingTheme = (): (() => void) | undefined => {
  const form = findOnboardingForm()
  if (!form) return
  const controller = new AbortController()
  const { signal } = controller
  const draft = createDraft<Appearance>(form.dataset.userId)
  const getAppearance = bindThemeControls({
    form,
    signal,
    kept: draft.read() ?? undefined,
    onChange: (appearance) => draft.write(appearance),
  })
  if (!getAppearance) return
  bindOnboardingForm(form, () => ({ appearance: getAppearance() }), signal, {
    clear: () => {
      draft.clear()
      const appearance = getAppearance()
      updateCachedAppearance({
        themeCss: buildThemeCss(resolveTheme(appearance), appearance.mode),
        themeMode: appearance.mode,
      })
      invalidateCachedShell()
    },
  })
  return () => controller.abort()
}
