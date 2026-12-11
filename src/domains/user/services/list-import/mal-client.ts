/**
 * MyAnimeList public list client (API v2, client id header).
 *
 * @module domains/user/services/list-import/mal-client
 */
import { z } from 'zod'
import { MAL_API_BASE_URL, MAL_PAGE_SIZE } from '@user/constants'
import { listImportUpstreamError } from '@user/errors/list-import-errors'
import { userListStatusSchema } from '@user/schemas/user-list-schema'
import {
  capByRecency,
  createImportDeadline,
  normalizeScore,
  requestProviderJson,
} from './helpers'
import type { ImportedList, ImportedListEntry } from './types'

const pageSchema = z.object({
  data: z.array(
    z.object({
      node: z.object({ id: z.number() }),
      list_status: z.object({
        status: userListStatusSchema,
        score: z.number().nullish(),
        num_episodes_watched: z.number().nullish(),
        updated_at: z.string(),
      }),
    })
  ),
  paging: z.object({ next: z.string().optional() }).optional(),
})

const MAL_ORIGIN = new URL(MAL_API_BASE_URL).origin

/** `paging.next` is only followed on the MAL API origin (SSRF guard). */
const isTrustedNext = (next: string) => {
  try {
    return new URL(next).origin === MAL_ORIGIN
  } catch {
    return false
  }
}

const firstPageUrl = (username: string) => {
  const query = new URLSearchParams({
    fields: 'list_status',
    limit: String(MAL_PAGE_SIZE),
    sort: 'list_updated_at',
    nsfw: 'true',
  })
  return `${MAL_API_BASE_URL}/users/${encodeURIComponent(username)}/animelist?${query}`
}

/**
 * Reads a user's public MyAnimeList anime list.
 *
 * @remarks Pages are requested most recently updated first and followed
 * until the list ends or `limit` entries are collected.
 * @param username - MyAnimeList username
 * @param clientId - MAL API client id (`MAL_CLIENT_ID`)
 * @param limit - Maximum entries to return
 * @returns Normalized entries and whether the cap dropped some
 * @throws {ImportUserNotFoundError} Unknown user or private list
 * @throws {InfraError} `EXTERNAL_API_ERROR` on provider failure, bad body,
 *   unparseable timestamp or a `paging.next` outside the MAL origin
 */
export const fetchMalList = async (
  username: string,
  clientId: string,
  limit: number
): Promise<ImportedList> => {
  const deadline = createImportDeadline()
  const entries: ImportedListEntry[] = []
  // Reads one page and returns the URL of the next one, if any.
  const readPage = async (url: string): Promise<string | undefined> => {
    const body = await requestProviderJson({
      provider: 'mal',
      username,
      url,
      init: { headers: { 'X-MAL-CLIENT-ID': clientId } },
      deadline,
    })
    const parsed = pageSchema.safeParse(body)
    if (!parsed.success) throw listImportUpstreamError('mal', 'invalid body')
    for (const { node, list_status } of parsed.data.data) {
      const updatedAt = new Date(list_status.updated_at)
      if (Number.isNaN(updatedAt.getTime())) {
        throw listImportUpstreamError('mal', 'invalid body')
      }
      entries.push({
        malId: node.id,
        status: list_status.status,
        score: normalizeScore(list_status.score),
        episodesWatched: list_status.num_episodes_watched ?? null,
        updatedAt,
      })
    }
    const next = parsed.data.paging?.next
    if (next && !isTrustedNext(next)) {
      throw listImportUpstreamError('mal', 'untrusted paging url')
    }
    return next
  }
  // Sequential by nature: each page URL comes from the previous response.
  const followPages = async (
    url: string | undefined
  ): Promise<string | undefined> => {
    if (!url || entries.length >= limit) return url
    return followPages(await readPage(url))
  }
  const url = await followPages(firstPageUrl(username))
  const capped = capByRecency(entries, limit)
  return {
    entries: capped.entries,
    truncated: capped.truncated || Boolean(url),
  }
}
