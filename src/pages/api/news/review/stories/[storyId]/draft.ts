/**
 * Write the draft of one story.
 *
 * @module pages/api/news/review/stories/[storyId]/draft
 *
 * **Route:** `POST /api/news/review/stories/:storyId/draft`
 *
 * **Authentication:** editors only; anybody else gets the not-found page.
 * Spends the AI budget.
 */
import { editorRoute } from '@news/middleware/editor-route'
import { newsStoryDraftRequestSchema } from '@news/schemas'
import { reviewService } from '@news/services/review'

export const POST = editorRoute({
  schema: newsStoryDraftRequestSchema,
  isAi: () => true,
  run: ({ params }) => reviewService.writeStory(params.storyId),
})
