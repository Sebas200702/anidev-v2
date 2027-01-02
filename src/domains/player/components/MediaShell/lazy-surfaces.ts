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
export const KindSettings = lazy(() =>
  import('@player/components/SettingsAside/KindSettings').then((m) => ({
    default: m.KindSettings,
  }))
)
export const ChapterArtwork = lazy(() =>
  import('@player/components/MangaReader/ChapterArtwork').then((m) => ({
    default: m.ChapterArtwork,
  }))
)
export const MusicVideoSurface = lazy(() =>
  import('@player/components/MusicVideoSurface').then((m) => ({
    default: m.MusicVideoSurface,
  }))
)
export const MusicSwitchScreen = lazy(() =>
  import('@player/components/MusicVideoSurface').then((m) => ({
    default: m.MusicSwitchScreen,
  }))
)
export const QueueColumn = lazy(() =>
  import('@player/components/QueueColumn/QueueColumn').then((m) => ({
    default: m.QueueColumn,
  }))
)
export const QueuePeek = lazy(() =>
  import('@player/components/QueueColumn/QueuePeek').then((m) => ({
    default: m.QueuePeek,
  }))
)
export const QueueDrawer = lazy(() =>
  import('@player/components/QueueDrawer/QueueDrawer').then((m) => ({
    default: m.QueueDrawer,
  }))
)
