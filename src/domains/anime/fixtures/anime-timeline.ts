/**
 * JoJo-like timeline: four main titles, one side story, two alternatives.
 *
 * @module domains/anime/fixtures/anime-timeline
 */
import type { AnimeTimeline, AnimeTimelineBranch } from '@anime/types'
import { animeWatchOrderFixture } from './anime-watch-order'

const branch = (
  malId: number,
  title: string,
  premiered: string,
  kind: AnimeTimelineBranch['kind'],
  anchorMalId: number,
  {
    type = 'OVA',
    episodes = 6,
    members = null,
  }: { type?: string; episodes?: number; members?: number | null } = {}
): AnimeTimelineBranch => ({
  malId,
  title,
  titleEnglish: null,
  type,
  episodes,
  status: 'Finished Airing',
  premiered,
  smallImageUrl: `/media/anime/${malId}/poster/small/1?source=myanimelist`,
  href: `/anime/${malId}`,
  kind,
  anchorMalId,
  members,
})

export const animeTimelineFixture: AnimeTimeline = {
  main: animeWatchOrderFixture.slice(0, 4),
  order: { active: 'release', storyAvailable: true },
  branches: [
    branch(
      1735,
      'JoJo no Kimyou na Bouken: Stardust Crusaders (OVA)',
      '1993',
      'alternative',
      14719,
      { type: 'OVA', episodes: 6, members: 182000 }
    ),
    branch(
      8000,
      'JoJo no Kimyou na Bouken: Phantom Blood (Movie)',
      'Winter 2007',
      'alternative',
      14719,
      { type: 'Movie', episodes: 1, members: 64000 }
    ),
    branch(
      30000,
      'JoJo no Kimyou na Bouken: Stardust Crusaders - Special',
      'Spring 2016',
      'side-story',
      26055,
      { type: 'Special', episodes: 1, members: 9000 }
    ),
  ],
}
