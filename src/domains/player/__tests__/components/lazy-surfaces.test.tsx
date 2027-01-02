/**
 * The shell's lazy surfaces resolve to the named export of their module.
 *
 * @module domains/player/__tests__/components/lazy-surfaces
 */
import * as lazy from '@player/components/MediaShell/lazy-surfaces'
import { Suspense, type ComponentType } from 'react'
import { prerender } from 'react-dom/static'
import { describe, expect, it, vi } from 'vitest'

const stub = (name: string) => () => <span data-surface={name} />

vi.mock('@player/components/EpisodeDockBar', () => ({
  EpisodeDockBar: stub('EpisodeDockBar'),
}))
vi.mock('@player/components/EpisodeOverlay', () => ({
  EpisodeOverlay: stub('EpisodeOverlay'),
}))
vi.mock('@player/components/EpisodeFullscreenBar', () => ({
  EpisodeFullscreenBar: stub('EpisodeFullscreenBar'),
}))
vi.mock('@player/components/TrailerFullscreenBar', () => ({
  TrailerFullscreenBar: stub('TrailerFullscreenBar'),
}))
vi.mock('@player/components/MangaDockBar', () => ({
  MangaDockBar: stub('MangaDockBar'),
}))
vi.mock('@player/components/MangaReader', () => ({
  MangaReader: stub('MangaReader'),
  MangaMiniPage: stub('MangaMiniPage'),
}))
vi.mock('@player/components/EnhanceHost', () => ({
  EnhanceHost: stub('EnhanceHost'),
}))
vi.mock('@player/components/enhance-settings', () => ({
  EnhanceSettingsPanel: stub('EnhanceSettingsPanel'),
}))
vi.mock('@player/components/PrefsPanel', () => ({
  PrefsPanel: stub('PrefsPanel'),
}))
vi.mock('@player/components/LyricsStage', () => ({
  LyricsStage: stub('LyricsStage'),
}))
vi.mock('@player/components/MusicFullscreenBar', () => ({
  MusicFullscreenBar: stub('MusicFullscreenBar'),
}))
vi.mock('@player/components/KaraokeSheet', () => ({
  KaraokeSheet: stub('KaraokeSheet'),
}))
vi.mock('@player/components/SubtitleOverlay', () => ({
  SubtitleOverlay: stub('SubtitleOverlay'),
}))
vi.mock('@player/components/SettingsAside/KindSettings', () => ({
  KindSettings: stub('KindSettings'),
}))
vi.mock('@player/components/SubtitleStylePanel', () => ({
  SubtitleStylePanel: stub('SubtitleStylePanel'),
}))
vi.mock('@player/components/MangaReader/ChapterArtwork', () => ({
  ChapterArtwork: stub('ChapterArtwork'),
}))
vi.mock('@player/components/MusicVideoSurface', () => ({
  MusicVideoSurface: stub('MusicVideoSurface'),
  MusicSwitchScreen: stub('MusicSwitchScreen'),
}))
vi.mock('@player/components/QueueColumn/QueueColumn', () => ({
  QueueColumn: stub('QueueColumn'),
}))
vi.mock('@player/components/QueueColumn/QueuePeek', () => ({
  QueuePeek: stub('QueuePeek'),
}))
vi.mock('@player/components/QueueDrawer/QueueDrawer', () => ({
  QueueDrawer: stub('QueueDrawer'),
}))

const html = async (Surface: ComponentType) => {
  const { prelude } = await prerender(
    <Suspense fallback={null}>
      <Surface />
    </Suspense>
  )
  const chunks: string[] = []
  const decoder = new TextDecoder()
  for await (const chunk of prelude as unknown as AsyncIterable<Uint8Array>) {
    chunks.push(decoder.decode(chunk))
  }
  return chunks.join('')
}

describe('lazy surfaces', () => {
  const entries = Object.entries(lazy) as [string, ComponentType][]

  it('exposes the nineteen surfaces of the shell', () => {
    expect(entries).toHaveLength(19)
  })

  it.each(entries)('%s loads its own module', async (name, Surface) => {
    expect(await html(Surface)).toContain(`data-surface="${name}"`)
  })
})
