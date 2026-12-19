/**
 * Theme rows of the music tab, as `SearchSongCard` draws them.
 *
 * @module domains/seo/services/og-image/template/songs
 * @remarks `border bg-surface-raised rounded-editorial`, the square cover
 * tile (the music plate), the `OP` / `ED` badge before the mono title and
 * the artists in Nunito under it.
 */
import { OG_COLORS, OG_FONT_FAMILY, OG_RADIUS } from '@seo/constants/og-image'
import type { OgSong } from '@seo/services/og-image/types'
import { box, img, type OgElement } from './h'
import { SONG_PLATE_URI } from './plates'
import { ONE_LINE, mono } from './text'

const TILE = 60

/** `OP` is filled with the accent; `ED` is the quiet brand-950 chip. */
const badge = (kind: OgSong['badge']): OgElement =>
  box(
    mono(13, kind === 'OP' ? OG_COLORS.onAccent : OG_COLORS.ink, 0.1, {
      padding: '2px 8px',
      borderRadius: OG_RADIUS.editorial,
      backgroundColor: kind === 'OP' ? OG_COLORS.accent : OG_COLORS.brand950,
      border: `1px solid ${kind === 'OP' ? OG_COLORS.accent : OG_COLORS.brand900}`,
    }),
    kind
  )

const row = (song: OgSong): OgElement =>
  box(
    {
      alignItems: 'center',
      gap: 16,
      padding: 10,
      border: `1px solid ${OG_COLORS.border}`,
      borderRadius: OG_RADIUS.editorial,
      backgroundColor: OG_COLORS.surfaceRaised,
    },
    box(
      {
        width: TILE,
        height: TILE,
        flexShrink: 0,
        border: `1px solid ${OG_COLORS.borderStrong}`,
        borderRadius: OG_RADIUS.editorial,
        overflow: 'hidden',
      },
      img(SONG_PLATE_URI, TILE - 2, TILE - 2)
    ),
    box(
      { flexDirection: 'column', gap: 6, minWidth: 0, flex: 1 },
      box(
        { alignItems: 'center', gap: 10 },
        badge(song.badge),
        box(mono(20, OG_COLORS.text, 0, ONE_LINE), song.title)
      ),
      song.artist
        ? box(
            {
              fontFamily: OG_FONT_FAMILY.body,
              fontWeight: 400,
              fontSize: 17,
              color: OG_COLORS.textMuted,
              ...ONE_LINE,
            },
            song.artist
          )
        : null
    )
  )

/**
 * Up to two theme rows, stacked.
 *
 * @param width - Width of the text column, in px
 */
export const songRows = (songs: readonly OgSong[], width: number): OgElement =>
  box({ flexDirection: 'column', gap: 10, width }, ...songs.map(row))
