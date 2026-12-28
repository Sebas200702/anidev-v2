/**
 * Save an article.
 *
 * @module pages/api/news/review/articles/[id]
 *
 * **Route:** `PUT /api/news/review/articles/:id`
 *
 * **Authentication:** editors only (`NEWS_EDITOR_IDS`); anybody else gets the
 * not-found page. Never publishes. `409` for a stale `version`.
 */
import { editorRoute } from '@news/middleware/editor-route'
import { newsSaveRequestSchema } from '@news/schemas'
import { reviewService } from '@news/services/review'

export const PUT = editorRoute({
  schema: newsSaveRequestSchema,
  run: ({ params, body }, editorId) =>
    reviewService.save(params.id, body, editorId),
})
