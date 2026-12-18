/**
 * The account's recent progress.
 *
 * @module domains/search/components/continue-shelf/account
 */
import { CONTINUE_ENDPOINT } from './constants'
import type { ContinueItem } from './types'

/** Fetch signature, replaced in tests. */
export type ContinueFetch = (
  input: string,
  init?: RequestInit
) => Promise<Response>

const isItem = (value: unknown): value is ContinueItem => {
  if (typeof value !== 'object' || value === null) return false
  const { kind, title, href, updatedAt } = value as Record<string, unknown>
  return (
    (kind === 'anime' || kind === 'manga') &&
    typeof title === 'string' &&
    typeof href === 'string' &&
    typeof updatedAt === 'string'
  )
}

/** `GET /api/user/continue`; any failure is an empty list. */
export const fetchAccountItems = async (
  fetchImpl: ContinueFetch
): Promise<ContinueItem[]> => {
  try {
    const response = await fetchImpl(CONTINUE_ENDPOINT, {
      credentials: 'same-origin',
    })
    if (!response.ok) return []
    const body = (await response.json()) as { data?: unknown }
    return Array.isArray(body.data) ? body.data.filter(isItem) : []
  } catch {
    return []
  }
}
