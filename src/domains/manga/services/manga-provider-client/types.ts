/**
 * Types for the manga provider service client.
 *
 * @module domains/manga/services/manga-provider-client/types
 */

/** Input of one chapter-list resolve (`POST /v1/resolve-manga`). */
export interface ResolveChaptersRequest {
  malId: number
  title?: string
  synonyms?: string[]
  languages?: string[]
  forceRefresh?: boolean
}

/** Outcome of one resolve request; never an error. */
export interface ResolveChaptersResult {
  /** The service promoted at least one chapter source. */
  resolved: boolean
  /** `false` while slower providers still run in the background. */
  complete: boolean
  /**
   * Canonical languages with chapters, when the scraper reports them. The
   * cached early reply may omit it, so the stored chapters stay the source of
   * truth for the picker.
   */
  languages?: string[]
}

/** Input of one page resolve (`POST /v1/resolve-manga-pages`). */
export interface ResolvePagesRequest {
  provider: string
  ref: string
  language?: string
}

/** Outcome of one page resolve; `failed` covers every non-success. */
export type ResolvePagesResult =
  | {
      status: 'ok'
      /** Content format; defaults to `'images'` when omitted. */
      format?: 'images' | 'text'
      /** Upstream image URLs in reading order (empty for `'text'`). */
      pages: string[]
      /** Ordered prose paragraphs when `format === 'text'`. */
      text?: string[]
      /** Headers the image fetch needs (e.g. `Referer`). */
      headers: Record<string, string>
    }
  | { status: 'failed' }
