/**
 * Decides what a `/search` URL is: a redirect to its canonical form, a 404 or
 * a page to render.
 *
 * @module domains/search/utils/search-route/util
 */
import {
  buildSearchPath,
  legacyQueryToSearchState,
  mergeQueryIntoSearchState,
  parseSearchPath,
} from '@search/utils/search-url'

/**
 * Resolves the path and query of a `/search` request.
 *
 * @returns `state: null` for the landing
 */
export const resolveSearchRoute = (slug: string | undefined, url: URL) => {
  const redirect = (location: string) => ({
    kind: 'redirect' as const,
    location,
  })
  const segments = slug?.split('/').filter(Boolean) ?? []
  const isLanding = !segments.length && ![...url.searchParams].length

  // The GET filter form and old query-string links land on the canonical path.
  if (!segments.length && !isLanding) {
    const target = legacyQueryToSearchState(url.searchParams)
    return redirect(
      target.type === 'all' && !target.q ? '/search' : buildSearchPath(target)
    )
  }

  const parsed = isLanding ? null : parseSearchPath(segments)
  if (parsed && !parsed.ok) return { kind: 'not-found' as const }
  const pathState = parsed?.ok ? parsed.state : null
  // Query params on a composed path are folded into it, then 301 to the canonical URL.
  const state = pathState
    ? mergeQueryIntoSearchState(pathState, url.searchParams)
    : null
  if (state?.type === 'all' && !state.q) return redirect('/search')
  const canonicalPath = state ? buildSearchPath(state) : '/search'
  if (state && url.pathname.replace(/\/+$/, '') !== canonicalPath) {
    return redirect(canonicalPath)
  }
  return { kind: 'page' as const, state, canonicalPath }
}
