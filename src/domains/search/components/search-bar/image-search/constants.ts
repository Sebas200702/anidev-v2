/**
 * Constants of the image search.
 *
 * @module domains/search/components/search-bar/image-search/constants
 */
import { STATUS_CHIP_CLASSES } from '@utils/status'

/** MIME types the upload accepts (same set the endpoint validates). */
export const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

/** Id of the image-search form. */
export const FORM_ID = 'image-search'

/** Label style shared by the form fields (the `plate-label` look). */
export const FIELD_LABEL_CLASS = 'plate-label mb-1.5 block'

/** Control box of the image-link input. */
export const FIELD_CONTROL_CLASS =
  'bg-surface border-border-strong focus-within:border-brand-700 rounded-editorial flex h-11 items-center gap-2 border px-3'

/** Feedback failures by HTTP status. */
export const FAILURE_MESSAGES: Record<number, string> = {
  401: 'Sign in to send feedback.',
  404: 'This result expired. Search again to send feedback.',
}

/** Feedback failure with no specific message. */
export const DEFAULT_FAILURE = 'Could not send feedback. Please try again.'

/** Accent-outlined tag (the quick-search status chip frame). */
export const TAG_ACCENT_CLASS = `${STATUS_CHIP_CLASSES.root} border-editorial-accent text-editorial-ink`
