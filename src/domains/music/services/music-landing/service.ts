/**
 * Application service of the music landing.
 *
 * @module domains/music/services/music-landing/service
 */
import { musicLandingCache } from '@music/cache/music-landing'
import { musicLandingRepository } from '@music/repositories/music-landing'
import { toCards } from '@music/services/music-list'
import type { MusicLanding } from '@music/types'
import { toThemeSets } from './helpers'

export const musicLandingService = {
  /**
   * @param season - Season on air, lower case
   * @param year - Its year; later anime years are not listed
   * @returns Top openings and endings, this season's, themes by anime and year
   * @throws {InfraError} On database failure
   */
  async getLanding(season: string, year: number): Promise<MusicLanding> {
    return musicLandingCache.wrap(`${season}-${year}`, async () => {
      const [openings, endings, airing, byAnime, years] = await Promise.all([
        musicLandingRepository.findTop('OP', 5),
        musicLandingRepository.findTop('ED', 5),
        musicLandingRepository.findSeason(season, year, 12),
        musicLandingRepository.findByAnime(3),
        musicLandingRepository.findYears(year, 8),
      ])
      const ids = new Set(
        [
          ...openings,
          ...endings,
          ...airing,
          ...byAnime,
          ...years.map(({ leadId }) => ({ id: leadId })),
        ].flatMap(({ id }) => (id === null ? [] : [id]))
      )
      const cards = await toCards(
        await musicLandingRepository.findRows([...ids])
      )
      const byId = new Map(cards.map((card) => [card.id, card]))
      const pick = (rows: readonly { id: number }[]) =>
        rows.flatMap(({ id }) => byId.get(id) ?? [])

      return {
        openings: pick(openings),
        endings: pick(endings),
        season: pick(airing),
        anime: toThemeSets(byAnime, byId),
        years: years.map(({ year: of, total, leadId }) => ({
          year: of,
          total,
          lead: (leadId === null ? null : byId.get(leadId)) ?? null,
        })),
      }
    })
  },
}
