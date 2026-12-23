/**
 * @module lib/monitoring/data-collection
 *
 * Restrictive `dataCollection` baseline for every Sentry SDK we initialise.
 *
 * @remarks
 * Sentry 11 replaced `sendDefaultPii` with `dataCollection`, and an unset
 * `dataCollection` now collects user info, cookies, bodies and query data by
 * default. This object is the v10 `sendDefaultPii: false` equivalent, so its
 * privacy posture is kept. `cookies: false` collects no cookies at all: a
 * `{ deny }` list would still collect every non-denied cookie (e.g. `theme`).
 *
 * @see https://github.com/getsentry/sentry-javascript/blob/develop/MIGRATION.md
 */
const SENSITIVE_KEYS = ['forwarded', '-ip', 'remote-', 'via', '-user']

export const RESTRICTIVE_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { deny: SENSITIVE_KEYS },
    response: { deny: SENSITIVE_KEYS },
  },
  httpBodies: [],
  urlQueryParams: { deny: SENSITIVE_KEYS },
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: true, variables: false },
  frameContextLines: 7,
}
