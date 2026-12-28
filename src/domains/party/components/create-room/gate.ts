/**
 * Shows the form to an account and the sign-in message to a guest.
 *
 * @module domains/party/components/create-room/gate
 */
import { watchVisitor } from '@party/utils/watch-visitor'

export const syncCreateGate = (form: HTMLFormElement): void => {
  const signIn = form.parentElement?.querySelector<HTMLElement>(
    '[data-room-sign-in]'
  )
  if (!signIn) return
  watchVisitor((isGuest) => {
    form.hidden = isGuest
    signIn.hidden = !isGuest
  })
}
