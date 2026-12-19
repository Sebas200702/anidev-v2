/**
 * ShellErrorBoundary — keeps a render crash from freezing the player silently.
 *
 * @module domains/player/components/MediaShell/ShellErrorBoundary
 * @remarks
 * Without it a thrown render error (for example React #185, maximum update
 * depth) unmounts the whole shell and the page shows nothing. Retry bumps a
 * key so the children mount from scratch; the caller reports the error.
 */
import { isChunkLoadError, tryChunkReload } from '@utils/chunk-reload'
import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react'
import { ShellCrashNotice } from './ShellCrashNotice'

/** Props of {@link ShellErrorBoundary}. */
export interface ShellErrorBoundaryProps {
  children: ReactNode
  /** Called once per crash, with the React component stack when known. */
  onError?: (error: Error, componentStack?: string | null) => void
}

interface State {
  hasError: boolean
  /** Bumped on Retry: a new key remounts the children. */
  attempt: number
}

/** Error boundary of the persistent shell. */
export class ShellErrorBoundary extends Component<
  ShellErrorBoundaryProps,
  State
> {
  state: State = { hasError: false, attempt: 0 }

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error) && tryChunkReload()) return
    this.props.onError?.(error, info.componentStack)
  }

  private readonly retry = () =>
    this.setState((state) => ({ hasError: false, attempt: state.attempt + 1 }))

  private readonly reload = () => window.location.reload()

  render() {
    if (this.state.hasError)
      return <ShellCrashNotice onRetry={this.retry} onReload={this.reload} />
    return <Fragment key={this.state.attempt}>{this.props.children}</Fragment>
  }
}
