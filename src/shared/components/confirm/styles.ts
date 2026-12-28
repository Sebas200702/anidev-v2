/**
 * Classes of the confirmation, shared by the dialog and the showcase render.
 * The wrapper is a `group` with `data-layout`, `data-side`,
 * `data-alternative` (one other way) and `data-many` (two or more).
 *
 * @module shared/components/confirm/styles
 */
import type { ConfirmTone } from './types'

export const PANEL =
  'bg-surface-raised text-on-surface border-on-surface-subtle rounded-editorial flex max-h-[90dvh] flex-col gap-3.5 overflow-y-auto border-2 p-4.5 group-data-[layout=sheet]:gap-4 group-data-[layout=sheet]:rounded-none group-data-[layout=sheet]:border-x-0 group-data-[layout=sheet]:border-b-0 group-data-[layout=sheet]:px-5 group-data-[layout=sheet]:pt-6 group-data-[layout=sheet]:pb-[calc(1.75rem+env(safe-area-inset-bottom))]'
export const CARET =
  'bg-surface-raised border-on-surface-subtle absolute z-10 hidden size-3.5 rotate-45 border-t-2 border-l-2 group-data-[layout=anchored]:block group-data-[side=above]:-bottom-1.5 group-data-[side=above]:rotate-[225deg] group-data-[side=below]:-top-1.5'
export const TITLE =
  'font-label text-base leading-snug font-bold text-balance wrap-anywhere group-data-[layout=sheet]:text-lg'
export const TEXT =
  'text-on-surface-muted max-h-[50dvh] overflow-y-auto text-sm leading-normal wrap-anywhere whitespace-pre-line'
export const ACTIONS =
  'flex flex-col-reverse gap-3 md:grid md:grid-cols-2 md:group-data-many:flex'
/** One other way is a cell of the grid; more are a column of their own. */
export const ALTERNATIVES =
  'contents group-data-many:flex group-data-many:flex-col group-data-many:gap-3'
const BUTTON = 'min-h-11 !px-2'
export const CANCEL = `button-ghost ${BUTTON} md:group-data-alternative:order-last md:group-data-alternative:col-span-2`
export const ALTERNATIVE = `button-secondary ${BUTTON}`
export const ACCEPT: Readonly<Record<ConfirmTone, string>> = {
  danger: `button-destructive ${BUTTON}`,
  default: `button-primary ${BUTTON}`,
}
