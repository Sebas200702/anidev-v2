/**
 * Types of the html-cache unit.
 *
 * @module middleware/html-cache/types
 */

/** Request facts the HTML cache decision depends on. */
export interface HtmlCacheRequest {
  readonly method: string
  readonly pathname: string
  /** True when the request carried a session cookie marker. */
  readonly hasAuthCookie: boolean
}
