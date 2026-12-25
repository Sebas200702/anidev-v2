/**
 * Types of the shared toaster.
 *
 * @module shared/components/toaster/types
 */

/** What happened; it picks the colour, the default icon and the duration. */
export type ToastKind =
  'success' | 'removed' | 'added' | 'info' | 'error' | 'working'

/** Icons the left slot can draw when there is no artwork. */
export type ToastIcon =
  'check' | 'trash' | 'add' | 'info' | 'alert' | 'spinner' | 'link' | 'download'

/** The button of the ticket stub (`Undo`, `Retry`). */
export interface ToastAction {
  label: string
  run: () => unknown
}

export interface ToastInput {
  /** The same id replaces the toast in place. */
  id?: string
  kind: ToastKind
  title: string
  detail?: string
  /** Artwork URL for the left slot. */
  image?: string
  icon?: ToastIcon
  action?: ToastAction
  /** Milliseconds; overrides the duration of the kind. */
  duration?: number
  /** Passing news: left out when it would push out an action or an error. */
  isOptional?: boolean
}

/** A toast on screen. */
export interface ToastEntry extends Omit<ToastInput, 'id' | 'duration'> {
  id: string
  /** `null`: stays until something ends it. */
  duration: number | null
  /** Grows on every show, so a replaced toast is drawn again. */
  revision: number
}

/** Why the timers are stopped; each is released on its own. */
export type ToastHold = 'hover' | 'focus'
