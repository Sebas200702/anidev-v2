/**
 * Response helper shared by the crowd scene contribution routes (S29).
 *
 * @module pages/api/scene/contribute/respond
 * @remarks
 * Every answer is `Cache-Control: no-store`. Errors go through the shared
 * mapper (400/401/429/5xx); the one status it has no code for, `409`, is
 * built here from {@link SceneCrowdConflictError}.
 */
import {
  createErrorResponse,
  createSuccessResponse,
} from '@shared/http/create-api-response-util'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { SceneCrowdConflictError } from '@search/services/scene-crowd/errors'

const NO_STORE = { 'Cache-Control': 'no-store' }

/** Runs `run` and wraps its data or thrown error in the API envelope. */
export const respond = async (
  run: () => Promise<{ data: unknown; status: number }>
): Promise<Response> => {
  try {
    const { data, status } = await run()
    return jsonResponse(createSuccessResponse(data, status, {}), NO_STORE)
  } catch (error) {
    if (error instanceof SceneCrowdConflictError) {
      return jsonResponse(
        {
          data: null,
          status: 409,
          error: error.message,
          code: error.code,
          meta: {},
        },
        NO_STORE
      )
    }
    const { payload, headers } = createErrorResponse(error)
    return jsonResponse(payload, { ...headers, ...NO_STORE })
  }
}
