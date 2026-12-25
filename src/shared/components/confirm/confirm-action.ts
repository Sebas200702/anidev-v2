/**
 * The one way the app asks before doing something.
 *
 * @module shared/components/confirm/confirm-action
 */
import { bindConfirm } from './events'
import { confirmPart, fillConfirm } from './fill'
import { layoutConfirm } from './layout'
import type { ConfirmOptions, ConfirmResult } from './types'

let finishOpen: ((result: ConfirmResult) => void) | undefined

/**
 * Asks, one question at a time: a new one cancels the one before.
 *
 * @returns `'confirm'`, the alternative's id, or `null` when cancelled
 */
export const confirmAction = (
  options: ConfirmOptions
): Promise<ConfirmResult> => {
  finishOpen?.(null)
  const dialog = document.querySelector<HTMLDialogElement>(
    '[data-confirm-dialog]'
  )
  if (!dialog) return Promise.resolve(null)
  return new Promise((resolve) => {
    const listeners = new AbortController()
    const finish = (result: ConfirmResult) => {
      finishOpen = undefined
      listeners.abort()
      if (dialog.open) dialog.close()
      if (options.anchor?.isConnected) options.anchor.focus()
      resolve(result)
    }
    finishOpen = finish
    fillConfirm(dialog, options)
    bindConfirm(dialog, options, finish, listeners.signal)
    dialog.showModal()
    layoutConfirm(dialog, options.anchor)
    confirmPart(dialog, 'cancel').focus()
  })
}
