/**
 * Request of the image-search dialog.
 *
 * @module domains/search/components/search-bar/image-search/submit-image-search
 * @remarks
 * Sends an uploaded file as `FormData` or an image URL as JSON to
 * `POST /api/search/image` and folds every failure into one message.
 */
import type {
  ImageSearchMode,
  ImageSearchResponse,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'

/** Outcome of one search: the payload, or a user-facing message. */
export type SubmitOutcome =
  | { result: ImageSearchResult; id?: string }
  | { error: string }

type ErrorPayload = { error?: { message?: string }; message?: string } | null

/** The additive `id` of the cached result (S26), at the top level or in `data`. */
function readResultId(payload: object): string | undefined {
  const top = (payload as { id?: unknown }).id
  const inner = (payload as { data?: { id?: unknown } }).data?.id
  const id = typeof top === 'string' ? top : inner
  return typeof id === 'string' && id.length > 0 ? id : undefined
}

/** Searches by `file` when given, otherwise by `url`. */
export async function submitImageSearch(input: {
  file: File | null
  url: string
  mode: ImageSearchMode
}): Promise<SubmitOutcome> {
  try {
    let response: Response
    if (input.file) {
      const formData = new FormData()
      formData.append('image', input.file)
      formData.append('mode', input.mode)
      response = await fetch('/api/search/image', {
        method: 'POST',
        body: formData,
      })
    } else {
      response = await fetch('/api/search/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: input.url, mode: input.mode }),
      })
    }

    const payload = (await response.json().catch(() => null)) as
      | ImageSearchResponse
      | ErrorPayload

    if (!response.ok) {
      const errPayload = payload as ErrorPayload
      return {
        error:
          errPayload?.error?.message ??
          errPayload?.message ??
          `Image search failed (${response.status})`,
      }
    }
    if (payload && 'data' in payload) {
      return { result: payload.data, id: readResultId(payload) }
    }
    return { error: 'Unexpected response from image search.' }
  } catch {
    return {
      error: 'Network error while searching by image. Please try again.',
    }
  }
}
