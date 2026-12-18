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
import { announce } from '@settings/components/settings-page/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import { validateProfile } from '@user/components/onboarding-profile/helpers'
import { createPicker } from '@user/components/onboarding-profile/picker'
import { saveProfile } from '@user/components/onboarding-profile/requests'
import type {
  ImagePick,
  ProfileIdentity,
} from '@user/components/onboarding-profile/types'
import type { ProfileImageKind } from '@user/utils/profile-image'

const KINDS: readonly ProfileImageKind[] = ['avatar', 'banner']
const GUEST_PATH = 'site.profile'
const getToday = () => new Date().toISOString().slice(0, 10)

interface StoredPick {
  src: string
  key?: string
}

const isStoredPick = (value: unknown): value is StoredPick =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as StoredPick).src === 'string'

const readIdentity = (root: HTMLElement): ProfileIdentity => {
  const read = (selector: string) =>
    root.querySelector<HTMLInputElement>(selector)?.value ?? ''
  return {
    name: read('[name="name"]'),
    birthday: read('[name="birthday"]'),
    gender: read('[name="gender"]:checked'),
  }
}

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
  let hasProfile = root.dataset.hasProfile === 'true'
  let saved = readIdentity(root)

  const keepAsVisitor = (kind: ProfileImageKind, pick: ImagePick) => {
    writeSetting(`${GUEST_PATH}.${kind}`, { src: pick.src, key: pick.key })
    announce('Saved')
  }

  const keepInAccount = async (
    identity: ProfileIdentity,
    picked?: { kind: ProfileImageKind; pick: ImagePick }
  ) => {
    // The account only takes a whole profile, pictures included.
    if (Object.keys(validateProfile(identity, getToday())).length > 0) {
      return announce('Could not save it')
    }
    const failure = await saveProfile({
      userId: userId ?? '',
      hasProfile,
      identity,
      picks: picked ? { [picked.kind]: picked.pick } : {},
    })
    if (failure) return announce(failure)
    hasProfile = true
    saved = identity
    announce('Saved')
  }

  for (const kind of KINDS) {
    const image = root.querySelector<HTMLImageElement>(
      `[data-profile-image="${kind}"]`
    )
    const dialog = root.querySelector<HTMLElement>(
      `[data-image-picker="${kind}"]`
    )
    const edit = root.querySelector<HTMLElement>(`[data-edit-image="${kind}"]`)
    if (!image || !dialog || !edit) continue
    const stored = userId ? undefined : readSetting(`${GUEST_PATH}.${kind}`)
    if (isStoredPick(stored)) image.src = stored.src
    const picker = createPicker({
      dialog,
      signal,
      onSave: (pick) => {
        image.src = pick.thumb ?? pick.src
        if (userId) void keepInAccount(saved, { kind, pick })
        else keepAsVisitor(kind, pick)
      },
      onClose: () => edit.focus({ preventScroll: true }),
    })
    edit.addEventListener(
      'click',
      () => picker.open({ src: image.getAttribute('src') ?? '' }),
      { signal }
    )
  }

  const name = root.querySelector<HTMLInputElement>('[name="name"]')
  if (!userId && name) {
    const stored = readSetting(`${GUEST_PATH}.name`)
    if (typeof stored === 'string') name.value = stored
  }

  root.addEventListener(
    'change',
    (event) => {
      const input = event.target as HTMLInputElement
      if (!input.name) return
      if (!userId) {
        if (input.name === 'name') {
          writeSetting(`${GUEST_PATH}.name`, input.value.trim() || undefined)
          announce('Saved')
        }
        return
      }
      const identity = readIdentity(root)
      const errors = validateProfile(identity, getToday())
      input.setAttribute(
        'aria-invalid',
        String(Boolean(errors[input.name as keyof ProfileIdentity]))
      )
      // An answer that is missing waits: the rest is only saved when whole.
      if (Object.keys(errors).length === 0) void keepInAccount(identity)
    },
    { signal }
  )
  return () => controller.abort()
}
