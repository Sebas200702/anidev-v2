/**
 * Public exports for the long-form content renderer.
 *
 * @module shared/components/prose
 *
 * @see {@link Prose}
 */

export { default as Prose } from './prose.astro'
export { default as InlineText } from './inline-text.astro'
export { isExternalHref, parseInline } from './inline'
export type { InlineToken } from './inline'
export type {
  ChecklistItem,
  IllustrationName,
  ContactCardProps,
  ContentBlock,
  ContentSection,
  FaqItem,
  SummaryItem,
} from './types'
