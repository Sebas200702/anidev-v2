/**
 * @module domains/settings/utils/change-toast/types
 */

/** A change that was kept, as the toaster tells it. */
export interface Change {
  /** One per setting, so a burst updates one toast in place. */
  id: string
  title: string
  detail?: string
  /** Puts back what was there before this change; without it, no Undo. */
  undo?: () => unknown
}
