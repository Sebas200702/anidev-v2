/**
 * Makes the review routes answer a visitor exactly as a missing path does.
 *
 * @module domains/news/middleware/editor-gate/middleware
 * @remarks
 * Only a bodyless 404 from a middleware is redrawn by Astro as the not-found
 * page of the asked URL. The outer middleware must leave it unstamped
 * (`isHidden`): its headers would win over those of the redrawn page. Matching
 * the route pattern covers encoded paths.
 */
import { editorIdOf } from '@news/policies/editor'
import type { MiddlewareHandler } from 'astro'

const PRIVATE = ['/news/review', '/api/news/review']
const hidden = new WeakSet<Response>()

export const isHidden = (response: unknown): boolean =>
  response instanceof Response && hidden.has(response)

export const hideFromVisitors: MiddlewareHandler = (context, next) => {
  const route = context.routePattern
  const isPrivate = PRIVATE.some((prefix) => route.startsWith(prefix))
  if (!isPrivate || editorIdOf(context.locals)) return next()
  const response = new Response(null, { status: 404 })
  hidden.add(response)
  return Promise.resolve(response)
}
