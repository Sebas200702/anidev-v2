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
export type SubmitOutcome = { result: ImageSearchResult } | { error: string }

type ErrorPayload = { error?: { message?: string }; message?: string } | null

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
    if (payload && 'data' in payload) return { result: payload.data }
    return { error: 'Unexpected response from image search.' }
  } catch {
    return {
      error: 'Network error while searching by image. Please try again.',
    }
  }
}
