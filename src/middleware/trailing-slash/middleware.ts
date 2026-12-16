/**
 * Astro middleware wrapper for the trailing-slash redirect.
 *
 * @module middleware/trailing-slash/middleware
 */
import { defineMiddleware } from 'astro:middleware'
import { resolveTrailingSlashRedirect } from './service'

/** Redirects trailing-slash URLs, otherwise continues the chain. */
export const trailingSlashMiddleware = defineMiddleware((context, next) => {
  const { pathname, search } = context.url
  return (
    resolveTrailingSlashRedirect({
      method: context.request.method,
      pathname,
      search,
    }) ?? next()
  )
})
