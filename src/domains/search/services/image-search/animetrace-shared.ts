/**
 * Constants and helpers shared by the AnimeTrace search and model discovery.
 *
 * @module domains/search/services/image-search/animetrace-shared
 */

import { env } from '@config/env'
import type { AnimeTraceDetection } from './animetrace-types'
import type { ImageInput } from './types'

export const DEFAULT_TIMEOUT_MS = 8_000
export const ROTATE_CODES = new Set([17728, 17731])
/** Quota exhausted (measured as HTTP 429 code 17737): retrying only burns budget. */
export const QUOTA_STOP_CODES = new Set([17737])

const DEFAULT_BASE_URL = 'https://api.animetrace.com'

export class NonRetryableAnimeTraceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NonRetryableAnimeTraceError'
  }
}

export function getBaseUrl(): string {
  return (env.ANIMETRACE_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
}

/** Rotation predicate: retry unless the error is final or the signal fired. */
export function canRotate(err: unknown, signal?: AbortSignal): boolean {
  return !(err instanceof NonRetryableAnimeTraceError) && !signal?.aborted
}

/** `true` when a 429 body carries a quota-stop code (never throws). */
export async function hasQuotaStopCode(response: Response): Promise<boolean> {
  try {
    const body = (await response.json()) as { code?: unknown }
    return typeof body.code === 'number' && QUOTA_STOP_CODES.has(body.code)
  } catch {
    return false
  }
}

export function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new NonRetryableAnimeTraceError('aborted')
}

export function buildSearchFormData(
  input: ImageInput,
  model: string | undefined
): FormData {
  const form = new FormData()
  form.append('is_multi', '1')
  form.append('ai_detect', '1')
  if (model) {
    form.append('model', model)
  }

  if (input.bytes) {
    const blob = new Blob([input.bytes as BlobPart], {
      type: input.mimeType ?? 'image/jpeg',
    })
    form.append('file', blob, 'image.jpg')
  } else if (input.url) {
    form.append('url', input.url)
  }

  return form
}

export function extractWorkTitles(detections: AnimeTraceDetection[]): string[] {
  const seen = new Set<string>()
  const ordered = [
    ...detections.filter((d) => !d.notConfident),
    ...detections.filter((d) => d.notConfident),
  ]

  for (const detection of ordered) {
    for (const char of detection.characters.slice(0, 2)) {
      const work = char.work.trim()
      if (work) {
        seen.add(work)
      }
    }
  }

  return Array.from(seen)
}
