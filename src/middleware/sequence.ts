/**
 * @module middleware/sequence
 *
 * Composes the request middleware chain: the cheap trailing-slash redirect
 * runs first, then session/rate-limit handling.
 */
import { sequence } from 'astro:middleware'
import { onRequest as authMiddleware } from './auth-middleware'
import { trailingSlashMiddleware } from './trailing-slash/middleware'

export const onRequest = sequence(trailingSlashMiddleware, authMiddleware)
