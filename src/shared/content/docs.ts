/**
 * Content of the Docs page.
 *
 * @module shared/content/docs
 */
import type { ContentSection } from '@components/prose'
import { DOCS_BASICS_SECTIONS } from './docs-basics'
import { DOCS_ENDPOINT_SECTIONS } from './docs-endpoints'

/** Conventions first, then the endpoints they apply to. */
export const DOCS_SECTIONS: readonly ContentSection[] = [
  ...DOCS_BASICS_SECTIONS.slice(0, 3),
  ...DOCS_ENDPOINT_SECTIONS,
  ...DOCS_BASICS_SECTIONS.slice(3),
]
