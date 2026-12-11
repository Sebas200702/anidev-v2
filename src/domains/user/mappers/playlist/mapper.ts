/**
 * Maps playlist rows to API payloads.
 *
 * @module domains/user/mappers/playlist/mapper
 */
import type { PlaylistSummaryRow } from '@user/repositories/playlist'
import type { PlaylistApi } from '@user/schemas/playlist-schema'

/** Serializes a playlist summary (dates as ISO strings, no owner id). */
export const mapPlaylist = (row: PlaylistSummaryRow): PlaylistApi => ({
  id: row.id,
  name: row.name,
  description: row.description,
  visibility: row.visibility,
  ownerKind: row.ownerKind,
  sourcePlaylistId: row.sourcePlaylistId,
  likeCount: row.likeCount,
  publishedAt: row.publishedAt?.toISOString() ?? null,
  trackCount: row.trackCount,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
})
