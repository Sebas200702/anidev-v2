/**
 * Catalog filters shared by the system-playlist queries.
 *
 * @module domains/music/repositories/system-playlist-tracks/playable
 */
import { db } from '@db/client'
import { music, musicResolution, musicVersion } from '@db/schemas/music'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { and, eq, exists, type SQL } from 'drizzle-orm'

/** The track has at least one stored `music_resolution` row. */
export const playableTrackFilter = (): SQL =>
  exists(
    db
      .select({ one: musicVersion.id })
      .from(musicVersion)
      .innerJoin(
        musicResolution,
        eq(musicResolution.musicVersionId, musicVersion.versionId)
      )
      .where(eq(musicVersion.musicId, music.id))
  )

/** Playable and not exclusively adult: what a public playlist may list. */
export const publicTrackFilter = (): SQL =>
  and(playableTrackFilter(), safeMusicFilter()) as SQL
