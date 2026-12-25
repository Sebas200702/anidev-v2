/**
 * Classes of a toast card, shared by the script and the showcase render.
 *
 * @module shared/components/toaster/styles
 */
import type { ToastKind } from './types'

const FOCUS =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'

export const CARD =
  'bg-surface-raised text-on-surface border-border-strong rounded-editorial shadow-hard data-[kind=error]:shadow-hard-danger pointer-events-auto relative flex min-h-21 w-full items-stretch overflow-hidden border-2'
export const SLOT =
  'bg-surface-overlay relative grid w-14.5 shrink-0 place-items-center overflow-hidden'
export const SLOT_INK: Readonly<Record<ToastKind, string>> = {
  success: 'text-success',
  removed: 'text-editorial-ink',
  added: 'text-editorial-ink',
  info: 'text-editorial-ink',
  error: 'text-danger-soft',
  working:
    'text-warning [&>svg]:animate-spin motion-reduce:[&>svg]:animate-none',
}
export const IMAGE = 'absolute inset-0 size-full object-cover'
export const BODY =
  'flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-3 pr-1 pl-3.5'
export const TITLE = 'text-15 leading-snug font-bold text-balance wrap-anywhere'
export const DETAIL = 'text-on-surface-muted text-13 leading-snug wrap-anywhere'
export const CLOSE = `text-on-surface-muted hover:text-on-surface grid w-10 shrink-0 cursor-pointer place-items-center ${FOCUS}`
export const ACTION = `font-label text-editorial-ink border-border-strong shrink-0 cursor-pointer border-l-2 border-dashed px-4 text-xs font-bold tracking-[0.18em] uppercase hover:bg-neutral-300/10 md:px-5 ${FOCUS}`
export const COUNTDOWN =
  'bg-brand-500 absolute bottom-0 left-0 h-[3px] w-full origin-left motion-reduce:hidden'
