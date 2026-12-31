/**
 * Request of the image search (the server picks the default cascade mode).
 *
 * @module domains/search/components/search-bar/image-search/submit-image-search
 * @remarks
 * Sends an uploaded file as `FormData` or an image URL as JSON to
 * `POST /api/search/image` and folds every failure into one message. Files
 * over the server cap are shrunk first ({@link shrinkImage}).
 */
import { clientText } from '@shared/i18n/translate/client'
import type {
  ImageSearchResponse,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'
import { shrinkImage, TOO_LARGE_MESSAGE } from './shrink-image'

/** Outcome of one search: the payload, or a user-facing message. */
export type SubmitOutcome =
  { result: ImageSearchResult; id?: string } | { error: string }

type ErrorPayload = { error?: { message?: string }; message?: string } | null

/** The additive `id` of the cached result (S26), at the top level or in `data`. */
function readResultId(payload: object): string | undefined {
  const top = (payload as { id?: unknown }).id
  const inner = (payload as { data?: { id?: unknown } }).data?.id
  const id = typeof top === 'string' ? top : inner
  return typeof id === 'string' && id.length > 0 ? id : undefined
}

/** `Retry-After` in seconds; a minute or anything else reads as a minute. */
function rateLimitMessage(response: Response): string {
  const seconds = Number(response.headers.get('retry-after'))
  if (!(seconds > 0 && seconds < 60))
    return clientText('Too many image searches. Try again in a minute.')
  return seconds === 1
    ? clientText('Too many image searches. Try again in 1 second.')
    : clientText('Too many image searches. Try again in {seconds} seconds.', {
        seconds,
      })
}

/** Searches by `file` when given, otherwise by `url`. */
export async function submitImageSearch(input: {
  file: File | null
  url: string
}): Promise<SubmitOutcome> {
  try {
    let response: Response
    if (input.file) {
      const file = await shrinkImage(input.file)
      if (!file) return { error: clientText(TOO_LARGE_MESSAGE) }
      const formData = new FormData()
      formData.append('image', file)
      response = await fetch('/api/search/image', {
        method: 'POST',
        body: formData,
      })
    } else {
      response = await fetch('/api/search/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: input.url }),
      })
    }

    if (response.status === 413) return { error: clientText(TOO_LARGE_MESSAGE) }
    if (response.status === 429) return { error: rateLimitMessage(response) }

    const payload = (await response.json().catch(() => null)) as
      | ImageSearchResponse
      | ErrorPayload

    if (!response.ok) {
      const errPayload = payload as ErrorPayload
      const reason = errPayload?.error?.message ?? errPayload?.message
      return {
        error: reason
          ? clientText(reason)
          : clientText('Image search failed ({status})', {
              status: response.status,
            }),
      }
    }
    if (payload && 'data' in payload) {
      return { result: payload.data, id: readResultId(payload) }
    }
    return { error: clientText('Unexpected response from image search.') }
  } catch {
    return {
      error: clientText(
        'Network error while searching by image. Please try again.'
      ),
    }
  }
}
