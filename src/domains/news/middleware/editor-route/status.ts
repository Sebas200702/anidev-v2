/**
 * @module domains/news/middleware/editor-route/status
 */
import type { ReviewRefusal } from '@news/services/review'

export const STATUS_BY_REASON: Record<ReviewRefusal, number> = {
  'not-found': 404,
  stale: 409,
  status: 409,
  'confirm-warnings': 409,
  'confirm-alerts': 409,
  'confirm-overwrite': 409,
  entry: 422,
  artwork: 422,
  language: 422,
  adult: 422,
  empty: 422,
  'not-written': 422,
}
