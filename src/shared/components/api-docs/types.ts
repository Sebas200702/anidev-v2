/**
 * Props of the API docs components.
 *
 * @module shared/components/api-docs/types
 */
import type { CodeSample, EndpointDoc } from '@shared/content/api-docs/types'

/** One sidebar group: a domain and its endpoints. */
export interface DocsNavGroup {
  name: string
  endpoints: readonly Pick<EndpointDoc, 'id' | 'path'>[]
}

/** A displayable example response. */
export interface ExampleResponse {
  body: unknown
  source: 'live' | 'fixture'
}

export interface EndpointCardProps {
  endpoint: EndpointDoc
  example: ExampleResponse
  /** Public base URL used in the samples. */
  baseUrl: string
}

export interface CodeTabsProps {
  /** Unique per page: radio group name and element ids derive from it. */
  id: string
  samples: readonly CodeSample[]
}

export interface JsonViewProps {
  /** Text to color; it is not parsed here. */
  text: string
  label: string
}

/** Props of {@link DocsHeading}. */
export interface DocsHeadingProps {
  /** Id of the `<h2>`, referenced by the section's `aria-labelledby`. */
  headingId: string
  title: string
  /** Faded Japanese word behind the title. */
  kanji?: string
}
