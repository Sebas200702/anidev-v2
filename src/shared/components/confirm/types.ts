/**
 * Types of the shared confirmation.
 *
 * @module shared/components/confirm/types
 */

/** `danger` for what destroys or affects others; `default` is the brand. */
export type ConfirmTone = 'danger' | 'default'

export interface ConfirmOptions {
  /** Trigger to point at; without a visible one the box is centered. */
  anchor?: HTMLElement | null
  title: string
  body?: string
  confirmLabel: string
  cancelLabel?: string
  tone?: ConfirmTone
  /**
   * Other ways forward, between cancel and confirm. Two or more stack at full
   * width in the order given, cancel last.
   */
  alternatives?: readonly { id: string; label: string }[]
}

/** `'confirm'`, the alternative's id, or `null` when cancelled. */
export type ConfirmResult = string | null
