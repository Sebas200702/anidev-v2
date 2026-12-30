/**
 * Client controller of `ThemePanel`.
 *
 * @module domains/settings/components/theme-panel/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { dismissToast } from '@components/toaster'
import { APPEARANCE_KEY, THEME_CSS_KEY } from '@settings/constants'
import { toastChange, toastFailure } from '@settings/utils/change-toast'
import { savePreferences } from '@user/components/onboarding-step/script'
import { bindThemeControls } from '@user/components/onboarding-theme/controls'
import { restoreTheme } from '@user/components/onboarding-theme/helpers'
import {
  invalidateCachedShell,
  updateCachedAppearance,
} from '@utils/client-session'
import { type Appearance, buildAppearanceCss } from '@utils/theme'
import { dropTheme, findDeleted } from './deletion'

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

  let saving = 0

  const save = async (
    appearance: Appearance,
    isSilent: boolean
  ): Promise<void> => {
    const before = kept
    saving++
    const isSaved = userId
      ? await savePreferences(userId, { appearance })
      : saveVisitor(appearance)
    saving--
    if (!isSaved) return sayUnsaved(appearance, before, isSilent)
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
      title: clientText('Theme saved'),
      undo: before && (() => goBack(before)),
    })
  }

  /** Tells the save that failed, taking a deletion back first. */
  const sayUnsaved = (
    appearance: Appearance,
    before: Appearance | undefined,
    isSilent: boolean
  ) => {
    const deleted = controls ? findDeleted(before, appearance) : []
    // Undone meanwhile: that Undo saves, and reports, by itself.
    const isUndone =
      controls && deleted.length && !findDeleted(before, controls()).length
    if (isUndone) return
    const redo = deleted.length
      ? rollBackDeletion(deleted, before as Appearance)
      : () => save(appearance, isSilent)
    toastFailure('theme:failed', clientText('Could not save your theme'), {
      retry: redo,
    })
  }

  /** Brings the themes back on screen; returns the way to delete them again. */
  const rollBackDeletion = (ids: string[], before: Appearance) => {
    if (!controls) return
    dismissToast('theme-deleted')
    controls.apply(
      ids.reduce((look, id) => restoreTheme(look, before, id), controls())
    )
    return () => {
      const next = ids.reduce((look, id) => dropTheme(look, id), controls())
      controls.apply(next)
      return save(next, false)
    }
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
      // With a save on its way, `kept` is about to change.
      if (!saving && JSON.stringify(appearance) === JSON.stringify(kept)) return
      timer = window.setTimeout(
        () => void save(appearance, options?.isSilent === true),
        SAVE_DELAY_MS
      )
    },
  })
  kept = controls?.()
  return () => controller.abort()
}
