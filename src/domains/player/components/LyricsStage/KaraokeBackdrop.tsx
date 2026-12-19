/**
 * KaraokeBackdrop — blurred cover behind the fullscreen lyrics.
 *
 * @module domains/player/components/LyricsStage/KaraokeBackdrop
 * @remarks
 * The anime's background (or the cover), oversized and blurred, under a token scrim that keeps the
 * lyrics readable. It is static (no per-frame work), lives on its own
 * compositor layer, ignores the pointer and crossfades when the track
 * changes (a plain swap under `prefers-reduced-motion`). Without a cover the
 * token gradient of the stage shows instead.
 */
import { Picture } from '@components/picture/Picture'
import { useEffect, useState } from 'react'
import {
  type BackdropLook,
  getBackdropCandidates,
  getBackdropStyles,
} from './karaoke-backdrop'

/** Props of {@link KaraokeBackdrop}. */
export interface KaraokeBackdropProps {
  animeId?: number
  artworkUrl?: string
  look: BackdropLook
}

const FADE_MS = 600

/** Blurred cover layer; renders nothing without a cover. */
export function KaraokeBackdrop({
  animeId,
  artworkUrl,
  look,
}: Readonly<KaraokeBackdropProps>) {
  const candidates = getBackdropCandidates({ animeId, artworkUrl })
  const key = candidates.join('|')
  const [failed, setFailed] = useState({ key, count: 0 })
  const skipped = failed.key === key ? failed.count : 0
  const url = candidates[skipped]
  const [previous, setPrevious] = useState<string>()
  const [current, setCurrent] = useState(url)
  useEffect(() => {
    if (url === current) return
    setPrevious(current)
    setCurrent(url)
    const timer = setTimeout(() => setPrevious(undefined), FADE_MS)
    return () => clearTimeout(timer)
  }, [url, current])
  if (!current) return null
  const styles = getBackdropStyles(look)
  return (
    <div
      aria-hidden="true"
      data-karaoke-backdrop
      className="pointer-events-none absolute inset-0 -z-10 transform-gpu overflow-hidden will-change-transform"
    >
      {[previous, current].map((src) =>
        src ? (
          <Picture
            key={src}
            imageUrl={src}
            alt=""
            loading="eager"
            fetchPriority="auto"
            optimize={false}
            placeholder={false}
            imageStyles="absolute inset-0 size-full"
            imgStyles={src === current ? 'karaoke-backdrop-img' : ''}
            imgAttrs={{ 'data-no-blur': true }}
            imgStyle={styles.image}
            onError={() => setFailed({ key, count: skipped + 1 })}
          />
        ) : null
      )}
      <div className="absolute inset-0" style={styles.base} />
      <div className="absolute inset-0" style={styles.edges} />
      <div className="absolute inset-0" style={styles.column} />
    </div>
  )
}
