/**
 * The one confirmation of the app. `confirm.astro` is mounted by the base
 * layout and is not re-exported: this barrel is imported by client code and
 * tests.
 *
 * @module shared/components/confirm
 * @example
 * ```ts
 * const answer = await confirmAction({ title, confirmLabel: 'Remove' })
 * ```
 */
export { confirmAction } from './confirm-action'
export type { ConfirmOptions, ConfirmResult, ConfirmTone } from './types'
