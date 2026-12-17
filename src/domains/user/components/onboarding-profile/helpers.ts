/**
 * Pure rules of the profile step.
 *
 * @module domains/user/components/onboarding-profile/helpers
 */
import { MAX_PROFILE_IMAGE_BYTES } from '@user/constants'
import {
  FIELD_ERRORS,
  OLDEST_BIRTHDAY,
  PROFILE_FIELDS,
  UPLOAD_TYPES,
} from './constants'
import type { ProfileFieldName, ProfileIdentity } from './types'

/** ISO dates sort as text, so they can be compared directly. */
const isRealBirthday = (birthday: string, today: string) =>
  birthday >= OLDEST_BIRTHDAY && birthday <= today

/** Whether one answer can be saved as it is. */
export const isAnswerValid = (
  field: ProfileFieldName,
  value: string,
  today: string
): boolean =>
  field === 'birthday' ? isRealBirthday(value, today) : value.trim() !== ''

/**
 * Checks the answers before they are sent.
 *
 * @param today - Current date, `YYYY-MM-DD`
 * @returns A message per answer that is missing or impossible
 */
export const validateProfile = (
  identity: ProfileIdentity,
  today: string
): Partial<ProfileIdentity> =>
  Object.fromEntries(
    PROFILE_FIELDS.filter(
      (field) => !isAnswerValid(field, identity[field], today)
    ).map((field) => [field, FIELD_ERRORS[field]])
  )

/** Whether a chosen file is an image the server accepts. */
export const isUploadable = ({ type, size }: File): boolean =>
  (UPLOAD_TYPES as readonly string[]).includes(type) &&
  size <= MAX_PROFILE_IMAGE_BYTES
