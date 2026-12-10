/**
 * Normalization and HTTP helpers shared by the list import providers.
 *
 * @module domains/user/services/list-import/helpers
 */
import {
  LIST_IMPORT_DEADLINE_MS,
  LIST_IMPORT_TIMEOUT_MS,
  NOT_FOUND_STATUSES,
} from '@user/constants'
import {
  importUserNotFound,
  listImportUpstreamError,
} from '@user/errors/list-import-errors'
import type { ImportedListEntry, ListImportProvider } from './types'

/**
 * Maps a provider score to the 1–10 list scale.
 *
 * @remarks `0` means unscored on both providers; a positive score under 1
 * (AniList decimals) is raised to the scale's floor.
 */
export const normalizeScore = (score: number | null | undefined) => {
  if (!score || score <= 0) return null
  return Math.min(10, Math.max(1, score))
}

/** Keeps the `limit` most recently updated entries. */
export const capByRecency = (entries: ImportedListEntry[], limit: number) => {
  const sorted = [...entries].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  )
  return { entries: sorted.slice(0, limit), truncated: sorted.length > limit }
}

/** Starts the budget one whole import shares across all provider requests. */
export const createImportDeadline = (): AbortSignal =>
  AbortSignal.timeout(LIST_IMPORT_DEADLINE_MS)

interface ProviderRequest {
  provider: ListImportProvider
  username: string
  url: string
  init: RequestInit
  /** Overall import deadline from {@link createImportDeadline}. */
  deadline?: AbortSignal
}

/**
 * Calls a list provider and returns its JSON body.
 *
 * @remarks Redirects are refused (the providers' endpoints never redirect, and
 * following one could leave the trusted host). Each request is bounded by its
 * own timeout and by the shared `deadline`.
 *
 * @throws {ImportUserNotFoundError} On `403`/`404` (unknown or private list)
 * @throws {InfraError} `EXTERNAL_API_ERROR` on network failure, timeout,
 *   any other non-2xx status or a non-JSON body
 */
export const requestProviderJson = async ({
  provider,
  username,
  url,
  init,
  deadline,
}: ProviderRequest): Promise<unknown> => {
  let response: Response
  try {
    const requestTimeout = AbortSignal.timeout(LIST_IMPORT_TIMEOUT_MS)
    response = await fetch(url, {
      ...init,
      redirect: 'error',
      signal: deadline
        ? AbortSignal.any([requestTimeout, deadline])
        : requestTimeout,
    })
  } catch (error) {
    throw listImportUpstreamError(provider, 'network', error)
  }
  if (NOT_FOUND_STATUSES.has(response.status))
    throw importUserNotFound(provider, username)
  if (!response.ok)
    throw listImportUpstreamError(provider, `status ${response.status}`)
  try {
    return await response.json()
  } catch (error) {
    throw listImportUpstreamError(provider, 'invalid body', error)
  }
}
