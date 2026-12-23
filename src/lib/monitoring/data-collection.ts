/**
 * @module lib/monitoring/data-collection
 *
 * Restrictive `dataCollection` baseline for every Sentry SDK we initialise.
 *
 * @remarks
 * Sentry 11 replaced `sendDefaultPii` with `dataCollection`, and an unset
 * `dataCollection` now collects user info, cookies, bodies and query data by
 * default. This object is the documented v10-default equivalent, so the
 * privacy posture of v10 (`sendDefaultPii: false`) is kept.
 *
 * @see https://github.com/getsentry/sentry-javascript/blob/develop/MIGRATION.md
 */
const SENSITIVE_KEYS = ['forwarded', '-ip', 'remote-', 'via', '-user']

export const RESTRICTIVE_DATA_COLLECTION = {
  userInfo: false,
  cookies: { deny: SENSITIVE_KEYS },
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
