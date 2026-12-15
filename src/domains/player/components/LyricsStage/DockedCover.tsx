/**
 * DockedCover — the cover column of the docked lyric view (MusicAudio,
 * FIG. 03): the song's art, its title and `artist · series`.
 *
 * @module domains/player/components/LyricsStage/DockedCover
 * @remarks Sized against the 16:9 frame (the figure draws a 280 px cover in
 * a 1040 px frame); phones keep the whole frame for the lyrics, and keep
 * the cover only while there are no lyrics to read.
 */

import { withArtworkWidth } from '@player/utils/artwork-width'

/** Props of {@link DockedCover}. */
export interface DockedCoverProps {
  title: string
  artist?: string
  series?: string
  artworkUrl?: string
  /** No lyrics to read (loading, missing, failed): shown on phones too. */
  isPinned?: boolean
}

/** Cover, title and credits, left of the lyrics. */
export function DockedCover(props: Readonly<DockedCoverProps>) {
  const credits = [props.artist, props.series].filter(Boolean).join(' · ')
  return (
    <div
      data-lyrics-cover
      className={`flex w-[27%] shrink-0 flex-col justify-center gap-4 ${
        props.isPinned
          ? 'max-sm:ml-4 max-sm:w-[34%] max-sm:gap-2'
          : 'max-sm:hidden'
      }`}
    >
      {props.artworkUrl ? (
        <img
          src={withArtworkWidth(props.artworkUrl, 640)}
          alt={`Cover of ${props.title}`}
          className="rounded-editorial shadow-lift aspect-square w-full object-cover"
        />
      ) : null}
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-label line-clamp-2 text-lg leading-tight font-bold uppercase">
          {props.title}
        </span>
        {credits ? (
          <span className="truncate text-sm text-neutral-300">{credits}</span>
        ) : null}
      </div>
    </div>
  )
}
