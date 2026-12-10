/**
 * Prop types for the shared {@link Modal}.
 *
 * @module shared/components/modal/types
 */

/**
 * Where the modal sits: centered, a sheet pinned to the bottom, or `free`
 * when the caller sizes and places it through `class`.
 */
export type ModalPlacement = 'center' | 'bottom' | 'free'

export interface ModalProps {
  /** `id` of the `<dialog>`; openers point at it with `data-modal-open`. */
  id: string
  /** Accessible name of the dialog. */
  label: string
  placement?: ModalPlacement
  /** Extra classes for the `<dialog>` (e.g. how it shows from `md`). */
  class?: string
}
