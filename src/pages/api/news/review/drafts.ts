/**
 * Write the drafts of the next few stories waiting.
 *
 * @module pages/api/news/review/drafts
 *
 * **Route:** `POST /api/news/review/drafts`
 *
 * **Authentication:** editors only; anybody else gets the not-found page.
 * Spends the AI budget.
 */
import { editorRoute } from '@news/middleware/editor-route'
import { newsNextDraftsRequestSchema } from '@news/schemas'
import { reviewService } from '@news/services/review'

export const POST = editorRoute({
  schema: newsNextDraftsRequestSchema,
  isAi: () => true,
  run: () => reviewService.writeNext(),
})
