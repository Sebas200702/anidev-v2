/**
 * Types of the Try-it island.
 *
 * @module shared/components/api-docs/try-it/types
 */
import type { EndpointDoc } from '@shared/content/api-docs/types'

/** What the page route hands the island. */
export interface TryItProps {
  endpoint: Pick<EndpointDoc, 'id' | 'path' | 'params' | 'example'>
  /** Public base URL, used for the copied curl command. */
  baseUrl: string
}

/** Outcome of one request. */
export interface TryResult {
  status: number
  ok: boolean
  /** Round trip in milliseconds. */
  ms: number
  /** Body size in bytes. */
  bytes: number
  /** Pretty JSON when the body parses, raw text otherwise. */
  body: string
  /** Visible explanation for rate limits and network failures. */
  notice?: string
}
