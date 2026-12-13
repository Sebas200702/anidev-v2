/**
 * MusicLyrics — island with the lyrics of the song page.
 *
 * @module domains/music/components/music-lyrics/MusicLyrics
 * @remarks
 * Container of {@link MusicLyricsView}. The page hands it the lyrics stored on
 * the server (never a fetch on render). It follows the persistent player:
 * while this song is the current one, the active line is marked and, when the
 * lyrics are synced, a click seeks the player to that line. "Buscar de nuevo"
 * asks the lyrics endpoint once and shows what comes back.
 */
import { useActiveLine } from '@player/components/LyricsStage/use-active-line'
import { useAutoscroll } from '@player/components/LyricsStage/use-autoscroll'
import { playbackControls } from '@player/services/coordinator/controls'
import { fetchLyrics } from '@player/services/lyrics/service'
import type { LyricsData } from '@player/services/lyrics/types'
import {
  useCurrentItem,
  usePlaybackPosition,
  usePlaybackStatus,
} from '@player/stores/use-player-store/selector-hooks'
import type { LyricLine } from '@player/utils/lyric-timing'
import { useRef, useState } from 'react'
import {
  getLyricTabs,
  getTranslationLayers,
  type LyricTab,
  type TranslationLayer,
} from './helpers'
import { MusicLyricsView } from './MusicLyricsView'

export interface MusicLyricsProps {
  musicId: number
  title: string
  /** Lyrics stored on the server, or `null` when there are none. */
  initial: LyricsData | null
}

const getViewStatus = (
  data: LyricsData | null,
  status: 'idle' | 'loading' | 'empty' | 'error'
) => {
  if (data) return 'ready'
  return status === 'loading' || status === 'error' ? status : 'empty'
}

export function MusicLyrics({ musicId, title, initial }: MusicLyricsProps) {
  const [data, setData] = useState(initial)
  const [status, setStatus] = useState<'idle' | 'loading' | 'empty' | 'error'>(
    initial ? 'idle' : 'empty'
  )
  const [tab, setTab] = useState<LyricTab>('original')
  const lines = data?.lines ?? []
  const layers = getTranslationLayers(lines)
  const [layer, setLayer] = useState<TranslationLayer>(layers[0]?.id ?? 'es')
  const [isFollowing, setIsFollowing] = useState(true)
  const listRef = useRef<HTMLOListElement>(null)

  const isThisSong = useCurrentItem()?.resourceId === `music:${musicId}`
  const isPlaying = usePlaybackStatus() === 'playing'
  const position = usePlaybackPosition()
  const isSynced = data?.isSynced ?? false
  const activeIndex = useActiveLine(
    lines,
    isSynced && isThisSong,
    0,
    isPlaying && isThisSong,
    position
  )
  useAutoscroll(listRef, isFollowing ? activeIndex : -1)

  const retry = async () => {
    setStatus('loading')
    const result = await fetchLyrics(musicId, undefined)
    if (result.status === 'ready') {
      setData(result.data)
      return setStatus('idle')
    }
    setStatus(result.status)
  }
  const seek = (line: LyricLine) => {
    if (line.timeMs !== undefined) playbackControls.seek(line.timeMs / 1000)
  }

  return (
    <MusicLyricsView
      title={title}
      status={getViewStatus(data, status)}
      lines={lines}
      isSynced={isSynced}
      tabs={getLyricTabs(lines)}
      tab={tab}
      layers={layers}
      layer={layer}
      activeIndex={activeIndex}
      isFollowing={isFollowing}
      listRef={listRef}
      onSeek={isThisSong && isSynced ? seek : undefined}
      onTab={setTab}
      onLayer={setLayer}
      onFollow={setIsFollowing}
      onRetry={retry}
    />
  )
}
