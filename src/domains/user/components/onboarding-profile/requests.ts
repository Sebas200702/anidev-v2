/**
 * Saves the profile step: the answers first, then each chosen image.
 *
 * @module domains/user/components/onboarding-profile/requests
 */
import type { ProfileImageKind } from '@user/utils/profile-image'
import type { ImagePick, ImagePicks, ProfileIdentity } from './types'

const FAILED = 'We could not save your profile. Try again in a moment.'
const IMAGE_FAILED: Record<ProfileImageKind, string> = {
  avatar: 'We could not save your picture. Try again or choose another one.',
  banner: 'We could not save your banner. Try again or choose another one.',
}
const HTTP_CONFLICT = 409

const sendJson = (method: string, url: string, body: unknown) =>
  fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const saveIdentity = async (
  userId: string,
  hasProfile: boolean,
  { name, birthday, gender }: ProfileIdentity
): Promise<boolean> => {
  // One field asks for the whole name, so there is no separate last name.
  const body = { name: name.trim(), lastName: '', birthday, gender }
  if (!hasProfile) {
    const created = await sendJson('POST', '/api/user', body)
    if (created.status !== HTTP_CONFLICT) return created.ok
  }
  return (await sendJson('PATCH', `/api/user/${userId}`, body)).ok
}

const sendImage = (
  userId: string,
  kind: ProfileImageKind,
  { key = '', file }: ImagePick
) => {
  const base = `/api/user/${userId}/${kind}`
  if (file) {
    const body = new FormData()
    body.set('file', file)
    return fetch(base, { method: 'PUT', body })
  }
  const [source, id, variant] = key.split(':')
  return source === 'character'
    ? sendJson('PUT', `${base}/character`, { characterId: Number(id) })
    : sendJson('PUT', `${base}/anime`, {
        animeId: Number(id),
        variant: Number(variant),
      })
}

interface SaveProfileInput {
  userId: string
  hasProfile: boolean
  identity: ProfileIdentity
  /** Emptied as images are saved, so a retry only sends what is left. */
  picks: ImagePicks
}

/**
 * Saves everything.
 *
 * @returns The message to show, or `undefined` when all of it was saved
 */
export const saveProfile = async ({
  userId,
  hasProfile,
  identity,
  picks,
}: SaveProfileInput): Promise<string | undefined> => {
  try {
    if (!(await saveIdentity(userId, hasProfile, identity))) return FAILED
    for (const kind of ['avatar', 'banner'] as const) {
      const pick = picks[kind]
      if (!pick || (!pick.key && !pick.file)) continue
      if (!(await sendImage(userId, kind, pick)).ok) return IMAGE_FAILED[kind]
      delete picks[kind]
    }
    return undefined
  } catch {
    return FAILED
  }
}
