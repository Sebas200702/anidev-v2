/**
 * TvSongTitle — cover, title and artist of the song on the TV.
 *
 * @module domains/tv/components/TvMusic/TvSongTitle
 */
import { Picture } from '@components/picture/Picture'
import type { MusicItem } from '@player/types'

export interface TvSongTitleProps {
  item: MusicItem
  /** Only read out: the lyrics already show the cover and the title. */
  isHidden: boolean
}

export function TvSongTitle({ item, isHidden }: Readonly<TvSongTitleProps>) {
  return (
    <div className={isHidden ? 'sr-only' : 'flex items-end gap-4'}>
      {item.artworkUrl ? (
        <Picture
          imageUrl={item.artworkUrl}
          alt=""
          loading="eager"
          imageStyles="rounded-editorial size-24 shrink-0 object-cover"
        />
      ) : null}
      <div className="min-w-0">
        <h1 className="font-heading text-28 line-clamp-1 font-bold">
          {item.title}
        </h1>
        <p className="text-15 truncate text-neutral-300">{item.subtitle}</p>
      </div>
    </div>
  )
}
