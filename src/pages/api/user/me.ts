/**
 * Current signed-in user & appearance bootstrap endpoint.
 *
 * @module pages/api/user/me
 *
 * **Route:** `GET /api/user/me`
 *
 * **Response:** `user.isAnonymous` is `true` for a visitor session, which gets
 * no avatar, look or account settings.
 *
 * **Authentication:** Session optional — returns `{ data: null, status: 200 }`
 * when unauthenticated to avoid noisy 401s on anonymous catalog page loads.
 * Always responds with `Cache-Control: private, no-store`.
 */
import type { APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { isRealUser } from '@auth/utils/is-real-user'
import { isEmailEnabled } from '@lib/email'
import { userAppearanceService } from '@user/services/user-appearance'

const PRIVATE_NO_STORE = 'private, no-store'

export const GET: APIRoute = withErrorHandling(async ({ locals }) => {
  const headers = new Headers({ 'Cache-Control': PRIVATE_NO_STORE })

  if (!locals.user) {
    return { data: null, status: 200, meta: {}, headers }
  }

  // A visitor has no profile, look or account settings: their preferences stay
  // on the device, so nothing is read for them.
  if (!isRealUser(locals.user)) {
    return {
      data: {
        user: {
          id: locals.user.id,
          name: locals.user.name,
          email: locals.user.email,
          avatar: null,
          canVerifyEmail: false,
          isAnonymous: true,
        },
        appearance: { themeCss: '', themeMode: 'dark' },
        account: null,
      },
      status: 200,
      meta: {},
      headers,
    }
  }

  const look = await userAppearanceService.getLook(locals.user.id)

  return {
    data: {
      user: {
        id: locals.user.id,
        name: locals.user.name,
        email: locals.user.email,
        avatar: look.avatar ?? locals.user.image ?? null,
        canVerifyEmail: !locals.user.emailVerified && isEmailEnabled(),
        isAnonymous: false,
      },
      appearance: {
        themeCss: look.themeCss,
        themeMode: look.themeMode ?? 'dark',
      },
      // Pages are cached without it: the browser takes the account's settings
      // from here.
      account: look.account,
    },
    status: 200,
    meta: {},
    headers,
  }
})
