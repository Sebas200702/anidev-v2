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

const ACCOUNT_CACHE_TTL_MS = 60_000

let cachedAccount: { items: ContinueItem[]; expiresAt: number } | null = null

/** Clears the in-memory account continue cache (tests / sign-out). */
export const resetAccountCache = (): void => {
  cachedAccount = null
}

/** `GET /api/user/continue`; any failure is an empty list. */
export const fetchAccountItems = async (
  fetchImpl: ContinueFetch
): Promise<ContinueItem[]> => {
  if (cachedAccount && Date.now() < cachedAccount.expiresAt) {
    return cachedAccount.items
  }
  try {
    const response = await fetchImpl(CONTINUE_ENDPOINT, {
      credentials: 'same-origin',
    })
    if (!response.ok) return []
    const body = (await response.json()) as { data?: unknown }
    if (!Array.isArray(body.data)) return []
    const items = body.data.filter(isItem)
    cachedAccount = { items, expiresAt: Date.now() + ACCOUNT_CACHE_TTL_MS }
    return items
  } catch {
    return []
  }
}
