/**
 * @module middleware/sequence
 *
 * Composes the request middleware chain: picture revisions, then
 * session/rate-limit handling.
 */
import { defineMiddleware, sequence } from 'astro:middleware'
import { ensureEntityRevisions } from '@media/services/entity-revisions'
import { hideFromVisitors } from '@news/middleware/editor-gate'
import { onRequest as authMiddleware } from './auth-middleware'

/** Starts this process's picture revisions; the request does not wait. */
const trackPictureRevisions = defineMiddleware((_, next) => {
  ensureEntityRevisions()
  return next()
})

export const onRequest = sequence(
  trackPictureRevisions,
  authMiddleware,
  hideFromVisitors
)
