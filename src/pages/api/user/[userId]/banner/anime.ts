/**
 * Anime banner as profile banner.
 *
 * @module pages/api/user/[userId]/banner/anime
 *
 * **Route:** `PUT /api/user/:userId/banner/anime` — authenticated, owner
 * only. Body `{ animeId, variant? }`. Sets the banner to the catalog's
 * `/media` anime banner, or to background number `variant` of the profile
 * gallery, and deletes any uploaded banner. Works without storage.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | Bad body, unknown/adult anime or no banner media |
 * | 401 | `AUTH_REQUIRED` | No session |
 * | 403 | `AUTH_FORBIDDEN` | `:userId` is not the session user |
 * | 404 | `USER_NOT_FOUND` | No profile |
 */
import type { APIContext } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { pickAnimeBannerSchema } from '@user/schemas/profile-image-schema'
import { userProfileResponseSchema } from '@user/schemas/user-schema'
import { profileImageService } from '@user/services/profile-image'
import {
  profileResult,
  requireOwner,
} from '@/pages/api/user/[userId]/_profile-image-handlers'

type Validated = { body: { animeId: number; variant?: number } }

/** Picks an anime banner (see module docs). */
export const PUT: (context: APIContext) => Promise<Response> =
  withZodValidation(pickAnimeBannerSchema)(
    withErrorHandling(
      async (context: APIContext & { validated: Validated }) =>
        profileResult(
          await profileImageService.pickAnimeBanner({
            ...requireOwner(context),
            ...context.validated.body,
          })
        ),
      { responseSchema: userProfileResponseSchema }
    )
  )
