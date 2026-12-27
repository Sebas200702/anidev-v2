/**
 * Change an article's status, or rewrite its draft.
 *
 * @module pages/api/news/review/articles/[id]/[action]
 *
 * **Route:** `POST /api/news/review/articles/:id/:action` with `publish`,
 * `unpublish`, `discard`, `restore` or `rewrite`.
 *
 * **Authentication:** editors only (`NEWS_EDITOR_IDS`); anybody else gets the
 * not-found page. Every action carries the `version` it was based on.
 * `rewrite` spends the AI budget (`rl:news-ai:<editor>`).
 */
import { editorRoute } from '@news/middleware/editor-route'
import { newsActionRequestSchema } from '@news/schemas'
import { reviewService } from '@news/services/review'

export const POST = editorRoute({
  schema: newsActionRequestSchema,
  isAi: ({ params }) => params.action === 'rewrite',
  run: ({ params, body }, editorId) => {
    const { id, action } = params
    if (action === 'publish') {
      return reviewService.publish(id, body as never, editorId)
    }
    if (action === 'rewrite') {
      const { version, overwrite } = body as {
        version: string
        overwrite?: boolean
      }
      return reviewService.rewrite(id, version, overwrite ?? false)
    }
    return reviewService[action](id, body.version)
  },
})
