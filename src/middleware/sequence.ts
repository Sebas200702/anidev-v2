/**
 * @module middleware/sequence
 *
 * Composes the request middleware chain: session/rate-limit handling.
 */
import { sequence } from 'astro:middleware'
import { hideFromVisitors } from '@news/middleware/editor-gate'
import { onRequest as authMiddleware } from './auth-middleware'

export const onRequest = sequence(authMiddleware, hideFromVisitors)
