/**
 * The answers of the profile form.
 *
 * @module domains/settings/components/profile-panel/identity
 */
import { validateProfile } from '@user/components/onboarding-profile/helpers'
import type { ProfileIdentity } from '@user/components/onboarding-profile/types'

export const isWhole = (identity: ProfileIdentity): boolean =>
  Object.keys(validateProfile(identity, new Date().toISOString().slice(0, 10)))
    .length === 0

export const readIdentity = (root: HTMLElement): ProfileIdentity => {
  const read = (selector: string) =>
    root.querySelector<HTMLInputElement>(selector)?.value ?? ''
  return {
    name: read('[name="name"]'),
    birthday: read('[name="birthday"]'),
    gender: read('[name="gender"]:checked'),
  }
}

export const fillIdentity = (root: HTMLElement, identity: ProfileIdentity) => {
  for (const name of ['name', 'birthday'] as const) {
    const input = root.querySelector<HTMLInputElement>(`[name="${name}"]`)
    if (input) input.value = identity[name]
  }
  for (const radio of root.querySelectorAll<HTMLInputElement>(
    '[name="gender"]'
  )) {
    radio.checked = radio.value === identity.gender
  }
}
