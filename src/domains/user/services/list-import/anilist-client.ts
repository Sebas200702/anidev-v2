/**
 * AniList public list client (GraphQL, no credentials).
 *
 * @module domains/user/services/list-import/anilist-client
 */
import { z } from 'zod'
import {
  ANILIST_GRAPHQL_URL,
  ANILIST_LIST_QUERY,
  ANILIST_STATUS_MAP,
} from '@user/constants'
import { listImportUpstreamError } from '@user/errors/list-import-errors'
import {
  capByRecency,
  createImportDeadline,
  normalizeScore,
  requestProviderJson,
} from './helpers'
import type { ImportedList, ImportedListEntry } from './types'

const responseSchema = z.object({
  data: z.object({
    MediaListCollection: z.object({
      lists: z.array(
        z.object({
          entries: z.array(
            z.object({
              mediaId: z.number().optional(),
              status: z.string(),
              score: z.number().nullish(),
              progress: z.number().nullish(),
              updatedAt: z.number().nullish(),
              media: z.object({ idMal: z.number().nullish() }),
            })
          ),
        })
      ),
    }),
  }),
})

type RawEntry = z.infer<
  typeof responseSchema
>['data']['MediaListCollection']['lists'][number]['entries'][number]

const toEntry = (raw: RawEntry): ImportedListEntry | undefined => {
  const status = ANILIST_STATUS_MAP[raw.status]
  if (!status) return undefined
  return {
    malId: raw.media.idMal ?? null,
    status,
    score: normalizeScore(raw.score),
    episodesWatched: raw.progress ?? null,
    // AniList reports 0/null for entries it never timestamped.
    updatedAt: new Date((raw.updatedAt ?? 0) * 1000),
  }
}

/**
 * Reads a user's public AniList anime list.
 *
 * @remarks Every list is read (custom lists hold entries hidden from the
 * status lists) and entries are deduped by media, keeping the newest copy;
 * the `limit` most recently updated are kept. An entry without a timestamp
 * (`updatedAt` null or `0`) counts as the oldest possible (epoch), so it can
 * only fill entries missing locally and never overwrite a stored one.
 * @param username - AniList username
 * @param limit - Maximum entries to return
 * @returns Normalized entries and whether the cap dropped some
 * @throws {ImportUserNotFoundError} Unknown user or private list
 * @throws {InfraError} `EXTERNAL_API_ERROR` on provider failure or bad body
 */
export const fetchAniListList = async (
  username: string,
  limit: number
): Promise<ImportedList> => {
  const deadline = createImportDeadline()
  const body = await requestProviderJson({
    provider: 'anilist',
    username,
    url: ANILIST_GRAPHQL_URL,
    init: {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: ANILIST_LIST_QUERY,
        variables: { userName: username },
      }),
    },
    deadline,
  })
  const parsed = responseSchema.safeParse(body)
  if (!parsed.success) throw listImportUpstreamError('anilist', 'invalid body')

  const unique = new Map<string, ImportedListEntry>()
  for (const { entries } of parsed.data.data.MediaListCollection.lists) {
    for (const raw of entries) {
      const entry = toEntry(raw)
      if (!entry) continue
      const id = raw.mediaId ?? entry.malId
      // Entries with no id at all cannot be deduped; keep each of them.
      const key = id === null ? `anon-${unique.size}` : `id-${id}`
      const current = unique.get(key)
      if (!current || entry.updatedAt > current.updatedAt) {
        unique.set(key, entry)
      }
    }
  }
  return capByRecency([...unique.values()], limit)
}
