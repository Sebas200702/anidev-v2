/**
 * DockedCover — the cover column of the docked lyric view (MusicAudio,
 * FIG. 03): the song's art, its title and `artist · series`.
 *
 * @module domains/player/components/LyricsStage/DockedCover
 * @remarks Sized against the 16:9 frame (the figure draws a 280 px cover in
 * a 1040 px frame); phones keep the whole frame for the lyrics, and keep
 * the cover only while there are no lyrics to read. When the song changes
 * (a crossfade) both songs show while they cross: the outgoing cover and
 * title dissolve out over the incoming ones for `dissolveMs` (music.html
 * FIG. 07, "Saliendo / Entrando").
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { withArtworkWidth } from '@player/utils/artwork-width'
import { useEffect, useRef } from 'react'
import { fadeElement, useDissolve } from './use-dissolve'

/** Props of {@link DockedCover}. */
export interface DockedCoverProps {
  title: string
  artist?: string
  series?: string
  artworkUrl?: string
  /** No lyrics to read (loading, missing, failed): shown on phones too. */
  isPinned?: boolean
  /** How long two songs cross on a change (the crossfade); 300 ms default. */
  dissolveMs?: number
}

type Face = Pick<DockedCoverProps, 'title' | 'artist' | 'series' | 'artworkUrl'>

function CoverFace({ face }: Readonly<{ face: Face }>) {
  const credits = [face.artist, face.series].filter(Boolean).join(' · ')
  return (
    <>
      {face.artworkUrl ? (
        <Picture
          imageUrl={withArtworkWidth(face.artworkUrl, 640) ?? ''}
          alt={clientText('Cover of {title}', { title: face.title })}
          loading="eager"
          fetchPriority="auto"
          imageStyles="rounded-editorial shadow-lift aspect-square w-full"
        />
      ) : null}
      <div className="flex min-w-0 flex-col gap-1">
        <span
          data-cover-title
          className="font-label line-clamp-2 text-lg leading-tight font-bold uppercase"
        >
          {face.title}
        </span>
        {credits ? (
          <span className="truncate text-sm text-neutral-300">{credits}</span>
        ) : null}
      </div>
    </>
  )
}

const FACE = 'flex flex-col gap-4 max-sm:gap-2'

/** Cover, title and credits, left of the lyrics. */
export function DockedCover(props: Readonly<DockedCoverProps>) {
  const { title, artist, series, artworkUrl } = props
  const durationMs = props.dissolveMs ?? 300
  const key = `${title}\0${artworkUrl ?? ''}`
  const leaving = useDissolve<Face>(
    key,
    { title, artist, series, artworkUrl },
    durationMs
  )
  const leavingRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLDivElement>(null)
  const isCrossing = leaving !== undefined
  // biome-ignore lint/correctness/useExhaustiveDependencies: one fade per song
  useEffect(() => {
    if (!isCrossing) return
    fadeElement(leavingRef.current, 1, 0, durationMs)
    fadeElement(currentRef.current, 0, 1, durationMs)
  }, [key, isCrossing])
  return (
    <div
      data-lyrics-cover
      className={`relative flex w-[27%] shrink-0 flex-col justify-center ${
        props.isPinned ? 'max-sm:ml-4 max-sm:w-[34%]' : 'max-sm:hidden'
      }`}
    >
      {leaving ? (
        <div
          data-cover-leaving
          aria-hidden="true"
          ref={leavingRef}
          className={`${FACE} pointer-events-none absolute inset-0 justify-center`}
        >
          <CoverFace face={leaving} />
        </div>
      ) : null}
      <div ref={currentRef} className={FACE}>
        <CoverFace face={{ title, artist, series, artworkUrl }} />
      </div>
    </div>
  )
}
