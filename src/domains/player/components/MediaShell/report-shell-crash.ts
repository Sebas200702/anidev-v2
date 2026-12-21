/**
 * Reports a render crash of the player shell to the monitoring backend.
 *
 * @module domains/player/components/MediaShell/report-shell-crash
 * @remarks
 * The Sentry/Rustrak client is initialised by `sentry.client.config.ts`;
 * `@sentry/react` loads on demand so the happy path pays nothing for it.
 * Never throws: a failing report must not hide the error notice.
 */

/** Sends `error` (and the React component stack) to monitoring. */
export const reportShellCrash = (
  error: Error,
  componentStack?: string | null
): void => {
  void import('@sentry/react')
    .then(({ captureException }) =>
      captureException(error, {
        tags: { surface: 'media-shell' },
        extra: { componentStack },
      })
    )
    .catch(() => undefined)
}
