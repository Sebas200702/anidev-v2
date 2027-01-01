/**
 * Types of the html-cache unit.
 *
 * @module middleware/html-cache/types
 */

/** Request facts the HTML cache decision depends on. */
export interface HtmlCacheRequest {
  readonly method: string
  readonly pathname: string
  /** Query string, `?` included or not. */
  readonly search?: string
  /** True when the request carried a session cookie marker. */
  readonly hasAuthCookie: boolean
  /** Raw `Cookie` header, used to detect cookies a page varies by. */
  readonly cookieHeader?: string | null
  /** `?_view=` the edge added, as the server entry passed it. */
  edgeView?: string | null
}
