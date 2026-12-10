/**
 * Public exports for the shared loading bar.
 *
 * @module shared/components/loading-bar
 */

export { default as LoadingBar } from './loading-bar.astro'
export type { LoadingBarProps } from './types'
export { finishLoadingBar, startLoadingBar } from './control'
