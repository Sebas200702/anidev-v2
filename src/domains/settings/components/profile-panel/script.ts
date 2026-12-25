/**
 * Client controller of `ProfilePanel`: every change is kept as it is made.
 *
 * @module domains/settings/components/profile-panel/script
 * @remarks
 * With an account the answers and the pictures go to the account; a visitor
 * keeps the name and the pictures of the gallery in this browser
 * (`site.profile`). A picture is chosen in the same dialogs as in the
 * onboarding.
 */
import { validateProfile } from '@user/components/onboarding-profile/helpers'
import type { ProfileIdentity } from '@user/components/onboarding-profile/types'
import { createAccountProfile } from './account'
import { readIdentity } from './identity'
import { bindPictures } from './pictures'
import { createVisitorName, keepVisitorPicture } from './visitor'

/**
 * Wires the panel.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initProfilePanel = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-profile-panel]')
  if (!root) return
  const controller = new AbortController()
  const { signal } = controller
  const { userId } = root.dataset
  const account = userId
    ? createAccountProfile({
        root,
        userId,
        hasProfile: root.dataset.hasProfile === 'true',
        identity: readIdentity(root),
      })
    : undefined

  bindPictures(root, signal, !account, (picture, pick) => {
    if (account) void account.keepPicture(picture, pick)
    else keepVisitorPicture(picture, pick)
  })

  const name = root.querySelector<HTMLInputElement>('[name="name"]')
  const keepName = !account && name ? createVisitorName(name) : undefined

  root.addEventListener(
    'change',
    (event) => {
      const input = event.target as HTMLInputElement
      if (!input.name) return
      if (!account) {
        if (input.name === 'name') keepName?.()
        return
      }
      const identity = readIdentity(root)
      const errors = validateProfile(
        identity,
        new Date().toISOString().slice(0, 10)
      )
      input.setAttribute(
        'aria-invalid',
        String(Boolean(errors[input.name as keyof ProfileIdentity]))
      )
      // An answer that is missing waits: the rest is only saved when whole.
      if (Object.keys(errors).length === 0) {
        void account.keepIdentity(identity)
      }
    },
    { signal }
  )
  return () => controller.abort()
}
