/**
 * Keeps the profile of an account: answers and pictures, and the way back.
 *
 * @module domains/settings/components/profile-panel/account
 */
import { clientText } from '@shared/i18n/translate/client'
import { toastChange, toastFailure } from '@settings/utils/change-toast'
import { saveProfile } from '@user/components/onboarding-profile/requests'
import type {
  ImagePick,
  ProfileIdentity,
} from '@user/components/onboarding-profile/types'
import type { ProfileImageKind } from '@user/utils/profile-image'
import { fillIdentity, isWhole } from './identity'
import type { Picture } from './types'

const FAILED = 'Could not save it'
const SAVED = 'Profile saved'

interface AccountOptions {
  root: HTMLElement
  userId: string
  hasProfile: boolean
  identity: ProfileIdentity
}

export const createAccountProfile = (options: AccountOptions) => {
  const { root, userId } = options
  let hasProfile = options.hasProfile
  let saved = options.identity

  /** @returns What went wrong; `''` when there is nothing to add */
  const send = async (
    identity: ProfileIdentity,
    picks: Partial<Record<ProfileImageKind, ImagePick>> = {}
  ): Promise<string | undefined> => {
    // The account only takes a whole profile, pictures included.
    if (!isWhole(identity)) return ''
    const failure = await saveProfile({
      userId,
      hasProfile,
      identity,
      picks,
    })
    if (failure) return failure
    hasProfile = true
    saved = identity
  }

  const fail = (id: string, detail: string, retry: () => unknown) =>
    toastFailure(
      id,
      clientText(FAILED),
      detail ? { detail: clientText(detail), retry } : {}
    )

  const restoreIdentity = async (identity: ProfileIdentity): Promise<void> => {
    fillIdentity(root, identity)
    const failure = await send(identity)
    if (failure !== undefined) {
      fail('profile', failure, () => restoreIdentity(identity))
    }
  }

  const keepIdentity = async (identity: ProfileIdentity): Promise<void> => {
    const before = saved
    const canGoBack = hasProfile && isWhole(before)
    const failure = await send(identity)
    if (failure !== undefined) {
      return fail('profile', failure, () => keepIdentity(identity))
    }
    toastChange({
      id: 'profile',
      title: clientText(SAVED),
      undo: canGoBack ? () => restoreIdentity(before) : undefined,
    })
  }

  const restorePicture = async (
    picture: Picture,
    pick: ImagePick
  ): Promise<void> => {
    const newer = picture.current
    picture.show(pick)
    const failure = await send(saved, { [picture.kind]: pick })
    if (failure === undefined) {
      picture.current = pick
      return
    }
    picture.show(newer)
    fail(`profile:${picture.kind}`, failure, () =>
      restorePicture(picture, pick)
    )
  }

  const keepPicture = async (
    picture: Picture,
    pick: ImagePick
  ): Promise<void> => {
    const before = picture.current
    // Only a gallery picture can be sent again; an upload replaced is gone.
    const key = before.key ?? picture.findKey(before.src)
    picture.show(pick)
    const failure = await send(saved, { [picture.kind]: pick })
    if (failure !== undefined) {
      picture.show(before)
      return fail(`profile:${picture.kind}`, failure, () =>
        keepPicture(picture, pick)
      )
    }
    picture.current = pick
    const back = !pick.file && !before.file && key ? { ...before, key } : null
    toastChange({
      id: `profile:${picture.kind}`,
      title: clientText(SAVED),
      undo: back ? () => restorePicture(picture, back) : undefined,
    })
  }

  return { keepIdentity, keepPicture }
}
