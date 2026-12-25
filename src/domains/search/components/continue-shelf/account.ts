/**
 * The account's recent progress.
 *
 * @module domains/search/components/continue-shelf/account
 */
import { CONTINUE_ENDPOINT } from './constants'
import type { ContinueDismissal, ContinueItem } from './types'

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

export interface AccountContinue {
  items: ContinueItem[]
  dismissed: ContinueDismissal[]
}

const isDismissal = (value: unknown): value is ContinueDismissal => {
  const { kind, id, at } = (value ?? {}) as Record<string, unknown>
  return (
    (kind === 'anime' || kind === 'manga') &&
    typeof id === 'number' &&
    typeof at === 'string'
  )
}

let cachedAccount: (AccountContinue & { expiresAt: number }) | null = null

let generation = 0

/** Clears the in-memory account continue cache (writes / tests / sign-out). */
export const resetAccountCache = (): void => {
  cachedAccount = null
  generation += 1
}

/** `GET /api/user/continue`; any failure is an empty list. */
export const fetchAccount = async (
  fetchImpl: ContinueFetch
): Promise<AccountContinue> => {
  const empty: AccountContinue = { items: [], dismissed: [] }
  if (cachedAccount && Date.now() < cachedAccount.expiresAt) {
    return cachedAccount
  }
  const asked = generation
  try {
    const response = await fetchImpl(CONTINUE_ENDPOINT, {
      credentials: 'same-origin',
    })
    if (!response.ok) return empty
    const body = (await response.json()) as {
      data?: unknown
      meta?: { dismissed?: unknown }
    }
    if (!Array.isArray(body.data)) return empty
    const dismissed = body.meta?.dismissed
    const answer = {
      items: body.data.filter(isItem),
      dismissed: Array.isArray(dismissed) ? dismissed.filter(isDismissal) : [],
      expiresAt: Date.now() + ACCOUNT_CACHE_TTL_MS,
    }
    // A write since the request went out makes this answer too old to keep.
    if (asked === generation) cachedAccount = answer
    return answer
  } catch {
    return empty
  }
}

/** The entries of {@link fetchAccount}. */
export const fetchAccountItems = async (
  fetchImpl: ContinueFetch
): Promise<ContinueItem[]> => (await fetchAccount(fetchImpl)).items
