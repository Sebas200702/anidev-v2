/**
 * Validation for profile image requests.
 *
 * @module domains/user/schemas/profile-image-schema
 */
import { z } from 'zod'
import { idField, pathIdField } from '@shared/schemas/text-fields'
import {
  GALLERY_BANNERS_PER_ANIME,
  PROFILE_IMAGE_MIN_CROP_SIDE,
} from '@user/constants'

/** Multipart text field: a missing or empty field counts as unset. */
const formInteger = (min: number) =>
  z.preprocess(
    (value) => (value === null || value === '' ? undefined : value),
    z.coerce.number().int().min(min)
  )

/**
 * Crop box sent as multipart fields `x`, `y`, `width`, `height`, in pixels
 * of the EXIF-oriented source. All four are required once any is sent.
 */
export const profileImageCropSchema = z.object({
  x: formInteger(0),
  y: formInteger(0),
  width: formInteger(PROFILE_IMAGE_MIN_CROP_SIDE),
  height: formInteger(PROFILE_IMAGE_MIN_CROP_SIDE),
})

const ownerParams = z.strictObject({ userId: pathIdField })
const noQuery = z.strictObject({}).optional().default({})
const catalogId = idField

/** `PUT /api/user/:userId/avatar/character` — `{ characterId }`. */
export const pickCharacterAvatarSchema = z.strictObject({
  params: ownerParams,
  body: z.strictObject({ characterId: catalogId }),
  query: noQuery,
})

/**
 * `PUT /api/user/:userId/banner/anime` — `{ animeId, variant? }`. With
 * `variant`, one of the backgrounds the profile gallery offers.
 */
export const pickAnimeBannerSchema = z.strictObject({
  params: ownerParams,
  body: z.strictObject({
    animeId: catalogId,
    variant: z.number().int().min(1).max(GALLERY_BANNERS_PER_ANIME).optional(),
  }),
  query: noQuery,
})
