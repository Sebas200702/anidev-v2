/**
 * Application service of the product landing.
 *
 * @module domains/search/services/welcome/service
 * @remarks
 * The catalog pool is cached for a day; the order of its works, covers and
 * songs is drawn on every render, so each rebuild of the edge copy shows
 * others. A part that fails comes back empty and its section is left out.
 */
import { singleFlight } from '@lib/cache/single-flight'
import { musicLandingService } from '@music/services/music-landing'
import type { MusicCard } from '@music/types'
import { newsPageService } from '@news/services/news-pages'
import type { WelcomePage, WelcomeRequest } from '@search/types'
import { logger } from '@utils/logger-util'
import { type RandomSource, shuffle } from '@utils/random'
import { welcomeCache } from './cache'
import { loadPool } from './pool'
import { loadWeek } from './week'

const loadSongs = async (season: string, year: number) => {
  const landing = await musicLandingService.getLanding(season, year)
  const songs = [...landing.openings, ...landing.endings, ...landing.season]
  return [
    ...new Map<number, MusicCard>(
      songs.map((song) => [song.id, song])
    ).values(),
  ]
}

const orElse = async <T>(part: Promise<T>, empty: T, name: string) => {
  try {
    return await part
  } catch (error) {
    logger.warn({ err: error }, `welcome ${name} unavailable`)
    return empty
  }
}

export const welcomeService = {
  /**
   * @param request - Season on air and the current instant
   * @param random - Uniform source; injectable for tests
   */
  async getPage(
    { season, year, now }: WelcomeRequest,
    random: RandomSource = Math.random
  ): Promise<WelcomePage> {
    const [pool, songs, week, news] = await Promise.all([
      orElse(
        singleFlight('search:welcome:pool', () =>
          welcomeCache.wrap('pool', loadPool)
        ),
        { works: [], posters: [] },
        'catalog'
      ),
      orElse(loadSongs(season, year), [], 'songs'),
      orElse(loadWeek(now), [], 'calendar'),
      orElse(newsPageService.getLatest(), [], 'news'),
    ])
    return {
      works: shuffle(pool.works, random),
      posters: shuffle(pool.posters, random),
      songs: shuffle(songs, random),
      week,
      news,
    }
  },
}
