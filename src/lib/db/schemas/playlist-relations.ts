/**
 * @module lib/db/schemas/playlist-relations
 *
 * Drizzle relation graph for playlists, kept apart from the tables to avoid circular imports.
 */
import { relations } from 'drizzle-orm'
import { user } from '@db/schemas/auth-schema'
import { music } from '@db/schemas/music'
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'

/** Relations: playlist → owner and tracks; track → playlist and music. */
export const playlistRelations = relations(playlist, ({ one, many }) => ({
  owner: one(user, { fields: [playlist.userId], references: [user.id] }),
  tracks: many(playlistTrack),
}))

export const playlistTrackRelations = relations(playlistTrack, ({ one }) => ({
  playlist: one(playlist, {
    fields: [playlistTrack.playlistId],
    references: [playlist.id],
  }),
  music: one(music, {
    fields: [playlistTrack.musicId],
    references: [music.id],
  }),
}))
