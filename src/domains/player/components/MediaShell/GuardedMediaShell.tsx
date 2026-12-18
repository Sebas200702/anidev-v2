/**
 * GuardedMediaShell — the shell island behind its error boundary.
 *
 * @module domains/player/components/MediaShell/GuardedMediaShell
 */
import { MediaShell } from './MediaShell'
import { reportShellCrash } from './report-shell-crash'
import { ShellErrorBoundary } from './ShellErrorBoundary'

/** What the layout mounts: a crash shows Retry / Reload, never a blank page. */
export function GuardedMediaShell() {
  return (
    <ShellErrorBoundary onError={reportShellCrash}>
      <MediaShell />
    </ShellErrorBoundary>
  )
}
