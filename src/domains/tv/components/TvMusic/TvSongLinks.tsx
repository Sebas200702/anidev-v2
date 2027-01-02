/**
 * TvSongLinks — the way from a song to its artist and its anime.
 *
 * @module domains/tv/components/TvMusic/TvSongLinks
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconDeviceTv, IconMicrophone } from '@tabler/icons-react'
import { TvControl } from '@tv/components/TvPlayer/TvControl'
import { openPlace } from '@tv/player/navigate'

export interface TvSongLinksProps {
  artistHref?: string
  animeHref?: string
}

export function TvSongLinks({
  artistHref,
  animeHref,
}: Readonly<TvSongLinksProps>) {
  return (
    <>
      {artistHref ? (
        <TvControl
          name="artist"
          label={clientText('Artist')}
          icon={IconMicrophone}
          onPress={() => openPlace(artistHref)}
        />
      ) : null}
      {animeHref ? (
        <TvControl
          name="anime"
          label={clientText('Anime')}
          icon={IconDeviceTv}
          onPress={() => openPlace(animeHref)}
        />
      ) : null}
    </>
  )
}
