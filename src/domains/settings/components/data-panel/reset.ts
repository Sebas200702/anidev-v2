/**
 * The two fresh starts of the data panel: asked first, undone from a toast.
 *
 * @module domains/settings/components/data-panel/reset
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import { toastChange, toastFailure } from '@settings/utils/change-toast'
import { readSetting } from '@settings/utils/settings-store'
import { resetGroups, resetTitles } from './storage'

const askAll = () => ({
  title: clientText('Reset all preferences?'),
  // A visitor's name and picture live with the preferences and go too.
  body: readSetting('site.profile')
    ? clientText(
        'Every preference and shortcut goes back to how it came, and the name and picture kept in this browser are cleared. Your theme stays.'
      )
    : clientText(
        'Every preference and shortcut goes back to how it came. Your profile and your theme stay.'
      ),
})

const askTitles = () => ({
  title: clientText('Reset choices in each title?'),
  body: clientText(
    'The language you chose in each anime and manga is forgotten.'
  ),
})

export const askAndReset = async (button: HTMLButtonElement) => {
  const isTitles = button.dataset.dataReset === 'titles'
  const answer = await confirmAction({
    ...(isTitles ? askTitles() : askAll()),
    anchor: button,
    confirmLabel: clientText('Reset'),
    tone: 'default',
  })
  if (!answer) return
  try {
    const undo = isTitles ? resetTitles() : resetGroups()
    toastChange({
      id: `reset:${button.dataset.dataReset}`,
      title: clientText('Settings reset'),
      detail: isTitles ? clientText('Choices in each title') : undefined,
      undo,
    })
  } catch {
    toastFailure('reset', clientText('Could not reset your preferences'))
  }
}
