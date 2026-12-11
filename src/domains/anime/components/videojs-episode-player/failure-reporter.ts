/**
 * Once-per-source failure reporting for a page load.
 *
 * @module anime/components/videojs-episode-player/failure-reporter
 */
import {
  parseSignedSourceRef,
  reportSourceFailure,
  type SignedSourceRef,
} from './report-source-failure'

/**
 * Creates a reporter that tells the server about a failing source only the
 * first time it fails in this page load.
 *
 * @param send - Transport, defaults to {@link reportSourceFailure}
 */
export const createFailureReporter = (
  send: (ref: SignedSourceRef) => void = reportSourceFailure
) => {
  const reported = new Set<number>()
  return (source: { id: number; url: string }): void => {
    if (reported.has(source.id)) return
    reported.add(source.id)
    const ref = parseSignedSourceRef(source.url)
    if (ref) send(ref)
  }
}
