/**
 * Current signed-in user & appearance bootstrap endpoint.
 *
 * @module pages/api/user/me
 *
 * **Route:** `GET /api/user/me`
 *
 * **Authentication:** Session optional — returns `{ data: null, status: 200 }`
 * when unauthenticated to avoid noisy 401s on anonymous catalog page loads.
 * Always responds with `Cache-Control: private, no-store`.
 */
import type { APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { isEmailEnabled } from '@lib/email'
import { userAppearanceService } from '@user/services/user-appearance'

const PRIVATE_NO_STORE = 'private, no-store'

export const GET: APIRoute = withErrorHandling(async ({ locals }) => {
  const headers = new Headers({ 'Cache-Control': PRIVATE_NO_STORE })

  if (!locals.user) {
    return { data: null, status: 200, meta: {}, headers }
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
