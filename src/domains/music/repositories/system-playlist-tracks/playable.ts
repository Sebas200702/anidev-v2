/**
 * Catalog filters shared by the system-playlist queries.
 *
 * @module domains/music/repositories/system-playlist-tracks/playable
 */
import { db } from '@db/client'
import { music, musicVersion } from '@db/schemas/music'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { and, eq, exists, type SQL } from 'drizzle-orm'

/**
 * The track has an AnimeThemes theme version. Its audio and video files are
 * resolved on demand when it plays, so a version is what makes it playable.
 */
export const playableTrackFilter = (): SQL =>
  exists(
    db
      .select({ one: musicVersion.id })
      .from(musicVersion)
      .where(eq(musicVersion.musicId, music.id))
  )

/** Playable and not exclusively adult: what a public playlist may list. */
export const publicTrackFilter = (): SQL =>
  and(playableTrackFilter(), safeMusicFilter()) as SQL
