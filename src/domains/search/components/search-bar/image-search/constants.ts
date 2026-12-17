/**
 * Constants of the image-search dialog.
 *
 * @module domains/search/components/search-bar/image-search/constants
 */
import type {
  ImageSearchLayer,
  ImageSearchMode,
} from '@search/schemas/image-search-schema'
import { STATUS_CHIP_CLASSES } from '@utils/status'

/** MIME types the upload accepts (same set the endpoint validates). */
export const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

/** Display name of the layer that answered. */
export const LAYER_LABELS: Record<ImageSearchLayer, string> = {
  hash: 'Catalog image',
  scene: 'Scene index',
  trace_moe: 'trace.moe',
  animetrace: 'AnimeTrace',
  vision_llm: 'Gemini Vision',
  none: 'No match',
}

/** Options of the "Search Layer" select. */
export const MODE_OPTIONS: ReadonlyArray<{
  value: ImageSearchMode
  label: string
}> = [
  { value: 'auto', label: 'Auto (Cascade)' },
  { value: 'trace_moe', label: 'trace.moe (Scene)' },
  { value: 'animetrace', label: 'AnimeTrace (Character)' },
  { value: 'vision_llm', label: 'Gemini Vision (AI)' },
]

/** Id of the form its footer button submits. */
export const FORM_ID = 'image-search'

/** Label style shared by the form fields (the `plate-label` look). */
export const FIELD_LABEL_CLASS = 'plate-label mb-1.5 block'

/** Control box shared by the URL input and the layer select. */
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
