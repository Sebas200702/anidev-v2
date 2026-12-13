/**
 * Lazily loaded surfaces of the persistent shell.
 *
 * @module domains/player/components/MediaShell/lazy-surfaces
 * @remarks
 * Episode and manga surfaces (and their engines) load only when an item of
 * that kind is shown, so a page with music never fetches them; the lyric
 * view loads with the first music track docked.
 */
import { lazy } from 'react'

export const EpisodeDockBar = lazy(() =>
  import('@player/components/EpisodeDockBar').then((m) => ({
    default: m.EpisodeDockBar,
  }))
)
export const EpisodeOverlay = lazy(() =>
  import('@player/components/EpisodeOverlay').then((m) => ({
    default: m.EpisodeOverlay,
  }))
)
export const EpisodeFullscreenBar = lazy(() =>
  import('@player/components/EpisodeFullscreenBar').then((m) => ({
    default: m.EpisodeFullscreenBar,
  }))
)
export const TrailerFullscreenBar = lazy(() =>
  import('@player/components/TrailerFullscreenBar').then((m) => ({
    default: m.TrailerFullscreenBar,
  }))
)
export const MangaDockBar = lazy(() =>
  import('@player/components/MangaDockBar').then((m) => ({
    default: m.MangaDockBar,
  }))
)
export const MangaReader = lazy(() =>
  import('@player/components/MangaReader').then((m) => ({
    default: m.MangaReader,
  }))
)
export const MangaMiniPage = lazy(() =>
  import('@player/components/MangaReader').then((m) => ({
    default: m.MangaMiniPage,
  }))
)
export const EnhanceHost = lazy(() =>
  import('@player/components/EnhanceHost').then((m) => ({
    default: m.EnhanceHost,
  }))
)
export const EnhanceSettingsPanel = lazy(() =>
  import('@player/components/EnhanceSettings').then((m) => ({
    default: m.EnhanceSettingsPanel,
  }))
)
export const PrefsPanel = lazy(() =>
  import('@player/components/PrefsPanel').then((m) => ({
    default: m.PrefsPanel,
  }))
)
export const LyricsStage = lazy(() =>
  import('@player/components/LyricsStage').then((m) => ({
    default: m.LyricsStage,
  }))
)
export const MusicFullscreenBar = lazy(() =>
  import('@player/components/MusicFullscreenBar').then((m) => ({
    default: m.MusicFullscreenBar,
  }))
)
export const KaraokeSheet = lazy(() =>
  import('@player/components/KaraokeSheet').then((m) => ({
    default: m.KaraokeSheet,
  }))
)
export const SubtitleOverlay = lazy(() =>
  import('@player/components/SubtitleOverlay').then((m) => ({
    default: m.SubtitleOverlay,
  }))
)
export const SubtitleStylePanel = lazy(() =>
  import('@player/components/SubtitleStylePanel').then((m) => ({
    default: m.SubtitleStylePanel,
  }))
)
