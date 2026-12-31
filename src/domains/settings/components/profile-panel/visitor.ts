/**
 * Keeps the name and the pictures of a visitor in this browser.
 *
 * @module domains/settings/components/profile-panel/visitor
 */
import { clientText } from '@shared/i18n/translate/client'
import { toStoredMediaUrl } from '@utils/media-revision'
import { toastChange } from '@settings/utils/change-toast'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import type { ImagePick } from '@user/components/onboarding-profile/types'
import type { Picture } from './types'

export const GUEST_PATH = 'site.profile'
const SAVED = 'Profile saved'

export const keepVisitorPicture = (picture: Picture, pick: ImagePick) => {
  const path = `${GUEST_PATH}.${picture.kind}`
  const stored = readSetting(path)
  const before = picture.current
  picture.show(pick)
  picture.current = pick
  writeSetting(path, { src: toStoredMediaUrl(pick.src), key: pick.key })
  const undo = () => {
    writeSetting(path, stored)
    picture.show(before)
    picture.current = before
  }
  toastChange({
    id: `profile:${picture.kind}`,
    title: clientText(SAVED),
    // An uploaded file does not outlive the page.
    undo: pick.file || before.file ? undefined : undo,
  })
}

/** @returns The handler of the name field */
export const createVisitorName = (input: HTMLInputElement) => {
  const path = `${GUEST_PATH}.name`
  const stored = readSetting(path)
  if (typeof stored === 'string') input.value = stored
  let shown = input.value

  return () => {
    const before = { stored: readSetting(path), shown }
    shown = input.value
    writeSetting(path, input.value.trim() || undefined)
    toastChange({
      id: 'profile',
      title: clientText(SAVED),
      undo: () => {
        writeSetting(path, before.stored)
        input.value = shown = before.shown
      },
    })
  }
}
