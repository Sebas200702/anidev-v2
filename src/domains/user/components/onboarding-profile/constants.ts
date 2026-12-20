/**
 * @module domains/user/components/onboarding-profile/constants
 */
import type { ProfileFieldName } from './types'

export const PROFILE_FIELDS: readonly ProfileFieldName[] = [
  'name',
  'birthday',
  'gender',
]

export const OLDEST_BIRTHDAY = '1900-01-01'

export const BIRTHDAY_ERRORS = {
  future: "Birthday can't be in the future.",
  tooOld: `Enter a date after ${OLDEST_BIRTHDAY.slice(0, 4)}.`,
} as const

export const FIELD_ERRORS: Record<ProfileFieldName, string> = {
  name: 'Enter your name.',
  birthday: 'Enter your date of birth.',
  gender: 'Choose an option.',
}

/** Same formats the server decodes. */
export const UPLOAD_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
] as const

export const PICKER_COPY = {
  avatar: { title: 'Choose a picture', upload: 'a photo' },
  banner: { title: 'Choose a banner', upload: 'a banner' },
} as const

/** Column of the form from `lg`; the preview and the picker start after it. */
export const PANEL_LEFT = 'lg:left-[max(40vw,440px)]'
