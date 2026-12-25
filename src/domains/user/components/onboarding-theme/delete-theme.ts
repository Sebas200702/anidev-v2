/**
 * Removes a theme of the user: asked first, undone from the toast.
 *
 * @module domains/user/components/onboarding-theme/delete-theme
 */
import { confirmAction } from '@components/confirm'
import { toast } from '@components/toaster'
import { type Appearance, MAX_CUSTOM_THEMES } from '@utils/theme'
import { removeTheme, restoreTheme } from './helpers'

interface DeleteThemeOptions {
  id: string
  button: HTMLElement
  get: () => Appearance
  set: (appearance: Appearance) => void
  /** Draws and keeps the look with the theme back. */
  restore: (appearance: Appearance) => void
}

/** @returns Whether it was removed */
export const deleteTheme = async ({
  id,
  button,
  get,
  set,
  restore,
}: DeleteThemeOptions): Promise<boolean> => {
  const name = get().customThemes.find((theme) => theme.id === id)?.name
  const answer = await confirmAction({
    anchor: button,
    title: 'Delete theme?',
    body: `"${name}" is removed from your themes.`,
    confirmLabel: 'Delete',
    tone: 'default',
  })
  if (!answer) return false
  const before = get()
  set(removeTheme(before, id))
  const undo = () => {
    if (get().customThemes.length >= MAX_CUSTOM_THEMES) {
      toast({
        id: 'theme-deleted',
        kind: 'error',
        title: 'Could not bring the theme back',
        detail: 'You have no room for another theme',
      })
      return
    }
    restore(restoreTheme(get(), before, id))
  }
  toast({
    id: 'theme-deleted',
    kind: 'removed',
    title: 'Theme deleted',
    detail: name,
    action: { label: 'Undo', run: undo },
  })
  return true
}
