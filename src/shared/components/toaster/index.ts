/**
 * The one toaster of the app. `toaster.astro` is mounted by the base layout
 * and is not re-exported: this barrel is imported by client code and tests.
 *
 * @module shared/components/toaster
 * @example
 * ```ts
 * toast({ kind: 'removed', title: 'Removed', action: { label: 'Undo', run } })
 * ```
 */
export { toastAfterReload } from './after-reload'
export { dismissToast, toast } from './api'
export type { ToastAction, ToastIcon, ToastInput, ToastKind } from './types'
