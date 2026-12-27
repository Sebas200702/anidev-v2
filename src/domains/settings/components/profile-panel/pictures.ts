/**
 * Avatar and banner of the profile panel, with their pickers.
 *
 * @module domains/settings/components/profile-panel/pictures
 */
import { toStoredMediaUrl } from '@utils/media-revision'
import { readSetting } from '@settings/utils/settings-store'
import { createPicker } from '@user/components/onboarding-profile/picker'
import type { ImagePick } from '@user/components/onboarding-profile/types'
import type { ProfileImageKind } from '@user/utils/profile-image'
import type { Picture } from './types'
import { GUEST_PATH } from './visitor'

const KINDS: readonly ProfileImageKind[] = ['avatar', 'banner']

const isStoredPick = (value: unknown): value is ImagePick =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ImagePick).src === 'string'

export const bindPictures = (
  root: HTMLElement,
  signal: AbortSignal,
  isVisitor: boolean,
  onPick: (picture: Picture, pick: ImagePick) => void
) => {
  for (const kind of KINDS) {
    const image = root.querySelector<HTMLImageElement>(
      `[data-profile-image="${kind}"]`
    )
    const dialog = root.querySelector<HTMLElement>(
      `[data-image-picker="${kind}"]`
    )
    const edit = root.querySelector<HTMLElement>(`[data-edit-image="${kind}"]`)
    if (!image || !dialog || !edit) continue
    const stored = isVisitor ? readSetting(`${GUEST_PATH}.${kind}`) : undefined
    if (isStoredPick(stored)) image.src = stored.src
    const picture: Picture = {
      kind,
      current: isStoredPick(stored)
        ? stored
        : { src: image.getAttribute('src') ?? '' },
      show: (pick) => {
        image.src = pick.thumb ?? pick.src
      },
      findKey: (src) =>
        [...dialog.querySelectorAll<HTMLElement>('[data-picker-option]')].find(
          ({ dataset }) =>
            toStoredMediaUrl(dataset.src ?? '') === toStoredMediaUrl(src) &&
            dataset.pickerOption !== 'upload'
        )?.dataset.pickerOption,
    }
    const picker = createPicker({
      dialog,
      signal,
      onSave: (pick) => onPick(picture, pick),
      onClose: () => edit.focus({ preventScroll: true }),
    })
    edit.addEventListener(
      'click',
      () => picker.open({ src: image.getAttribute('src') ?? '' }),
      { signal }
    )
  }
}
