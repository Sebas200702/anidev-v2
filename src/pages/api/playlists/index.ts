/**
 * `GET /api/playlists?q=&page=` — public search of **published** playlists
 * (never unlisted or private), most liked first, 20 per page.
 *
 * @module pages/api/playlists
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  publishedPlaylistsRequestSchema,
  publishedPlaylistsResponseSchema,
  type PublishedPlaylistsQuery,
} from '@user/schemas'
import { playlistService } from '@user/services'

export const GET: APIRoute = withZodValidation(publishedPlaylistsRequestSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & { validated: { query: PublishedPlaylistsQuery } }) => {
      const { items, page, pageSize } = await playlistService.searchPublished(
        validated.query
      )
      return {
        data: items,
        status: 200,
        meta: { count: items.length, page, pageSize },
        headers: new Headers({ 'Cache-Control': 'public, max-age=30' }),
      }
    },
    { responseSchema: publishedPlaylistsResponseSchema }
  )
)
