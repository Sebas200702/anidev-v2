/**
 * Auth fixtures for API E2E — a per-test authenticated request context.
 *
 * @module e2e/fixtures/auth
 * @remarks
 * `POST /api/auth/register` establishes a Better Auth session and sets the
 * session cookie on the {@link APIRequestContext} cookie jar, so the returned
 * context is authenticated for subsequent requests. Each test gets a **unique
 * throwaway user** (worker index + monotonic counter + timestamp), so
 * parallel workers never collide and no test depends on another's state.
 *
 * This exercises the real session path (middleware → Better Auth → cookie);
 * cookies are never minted by hand.
 */
import { randomUUID } from 'node:crypto'
import { test as base, expect, type APIRequestContext } from '@playwright/test'

/** Credentials of the throwaway user created for a test. */
export interface AuthedUser {
  email: string
  password: string
  name: string
}

interface AuthFixtures {
  authedUser: AuthedUser
  authedRequest: APIRequestContext
}

let userCounter = 0

/** Test object extended with `authedUser` and an authenticated `authedRequest`. */
export const test = base.extend<AuthFixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright parses the fixture signature; a no-dependency fixture must use an empty destructure.
  authedUser: async ({}, use, testInfo) => {
    userCounter += 1
    const unique = `${testInfo.workerIndex}-${userCounter}-${Date.now()}`
    await use({
      email: `e2e-${unique}@example.test`,
      password: randomUUID(),
      name: `E2E User ${unique}`,
    })
  },

  authedRequest: async ({ playwright, baseURL, authedUser }, use, testInfo) => {
    // A dedicated context does NOT inherit the project's `extraHTTPHeaders`, so
    // re-pin `accept` here. Do NOT send `Origin` / `Sec-Fetch-Site`: the
    // former is unnecessary under Astro 7 (JSON bodies and origin-less
    // DELETEs pass `checkOrigin`) and the latter is a forbidden header that
    // breaks subresource loads when forced.
    // A unique `x-forwarded-for` per test isolates rate-limiter buckets: all
    // workers share one egress IP, so without this the per-IP auth throttle
    // (10/min) trips on the suite itself. Production behavior is unchanged.
    const unique = `${testInfo.workerIndex}-${Date.now()}-${crypto.randomUUID()}`
    let hash = 0
    for (const char of unique)
      hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
    const forwardedFor = `10.${(hash >>> 16) & 255}.${(hash >>> 8) & 255}.${hash & 255}`
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        accept: 'application/json',
        'x-forwarded-for': forwardedFor,
      },
    })
    const response = await context.post('/api/auth/register', {
      data: authedUser,
    })
    expect(
      response.ok(),
      `register should establish a session (got ${response.status()})`
    ).toBeTruthy()

    await use(context)
    await context.dispose()
  },
})

export { expect }
