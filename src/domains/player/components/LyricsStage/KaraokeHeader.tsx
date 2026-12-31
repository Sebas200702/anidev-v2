/**
 * KaraokeHeader — banner of the fullscreen karaoke view, presentational.
 *
 * @module domains/player/components/LyricsStage/KaraokeHeader
 * @remarks
 * music.html FIG. 06: a chevron that leaves fullscreen, a 32 px cover, the
 * title with its OP/ED chip, `artist · series`, and the lyric controls
 * (supplied as `children`) on the right. The header is not positioned, so the
 * lyrics style panel anchors to the stage, never to this 56 px row. Always visible. Under 900 px the
 * controls wrap to their own row and the title truncates.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconChevronDown, IconMusic } from '@tabler/icons-react'
import type { ReactNode } from 'react'

/** Props of {@link KaraokeHeader}. */
export interface KaraokeHeaderProps {
  title: string
  artist?: string
  /** Anime the track belongs to; shown after the artist. */
  series?: string
  /** Theme label such as `ED 1`. */
  themeLabel?: string
  artworkUrl?: string
  /** Lyric toggles and the offset control. */
  children?: ReactNode
  onClose: () => void
}

/** Joins the artist and the series with a middle dot. */
export const getKaraokeSubline = (artist?: string, series?: string) =>
  [artist, series].filter(Boolean).join(' · ')

/** Header with the close chevron, track identity and lyric controls. */
export function KaraokeHeader(props: Readonly<KaraokeHeaderProps>) {
  const subline = getKaraokeSubline(props.artist, props.series)
  return (
    <header
      data-karaoke-header
      className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3 pb-2"
    >
      <button
        type="button"
        aria-label={clientText('Exit fullscreen')}
        className={QUIET_CLASS}
        onClick={props.onClose}
      >
        <IconChevronDown
          aria-hidden="true"
          className="size-6"
          strokeWidth={1.75}
        />
      </button>
      <span className="rounded-editorial bg-surface-raised grid size-8 shrink-0 place-items-center overflow-hidden">
        {props.artworkUrl ? (
          <Picture
            imageUrl={props.artworkUrl}
            alt=""
            loading="eager"
            fetchPriority="auto"
            imageStyles="aspect-square size-full"
          />
        ) : (
          <IconMusic
            aria-hidden="true"
            className="size-4 text-neutral-400"
            strokeWidth={1.75}
          />
        )}
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="flex items-center gap-2">
          <span className="font-heading truncate text-15 leading-tight font-bold text-neutral-50">
            {props.title}
          </span>
          {props.themeLabel ? (
            <span className="font-label rounded-editorial border-brand-300 text-brand-300 shrink-0 border px-1.5 text-9 font-bold tracking-[0.2em] uppercase">
              {props.themeLabel}
            </span>
          ) : null}
        </p>
        {subline ? (
          <p className="truncate text-xs text-neutral-300">{subline}</p>
        ) : null}
      </div>
      <div className="min-w-0 max-[900px]:order-last max-[900px]:w-full max-[900px]:overflow-x-auto">
        {props.children}
      </div>
    </header>
  )
}
