/**
 * The rounds of the music quiz, built from the landing's openings.
 *
 * @module domains/music/components/music-cta/rounds
 * @remarks Pure. A song without audio or anime stays out; the choices are
 * sorted by id, so their position says nothing about the answer.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MusicCard, MusicCardAnime } from '@music/types'
import { getMusicRoute } from '@player/utils/music-item'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'
import type { QuizChoice, QuizRound } from './types'

const CHOICES = 4

type Song = MusicCard & { anime: MusicCardAnime }

const isAskable = (song: MusicCard): song is Song =>
  song.isPlayable && song.audioUrl !== '' && song.anime !== null

const toChoice = ({ malId, title }: MusicCardAnime): QuizChoice => ({
  animeId: malId,
  title,
  posterUrl: buildMediaUrl({
    entity: 'anime',
    type: 'poster',
    size: 'large',
    entity_id: malId,
    source: 'myanimelist',
  }),
  href: buildCatalogHref('anime', malId, title),
})

/**
 * @param openings - Best-known openings, safe ones only
 * @returns One round per song; none with fewer than four different anime
 */
export const buildQuizRounds = (
  openings: readonly MusicCard[]
): QuizRound[] => {
  const songs = openings.filter(isAskable)
  const anime = [
    ...new Map(songs.map((s) => [s.anime.malId, s.anime])).values(),
  ]
  if (anime.length < CHOICES) return []

  return songs.map((song) => {
    const at = anime.findIndex(({ malId }) => malId === song.anime.malId)
    const choices = Array.from(
      { length: CHOICES },
      (_, step) => anime[(at + step) % anime.length] as MusicCardAnime
    ).sort((a, b) => a.malId - b.malId)
    return {
      musicId: song.id,
      audioUrl: song.audioUrl,
      duration: song.duration ?? undefined,
      songTitle: song.title,
      artists: song.artists.map(({ name }) => name).join(', '),
      coverUrl: song.coverUrl,
      songHref: getMusicRoute(song.id, song.title),
      answerId: song.anime.malId,
      answerTitle: song.anime.title,
      choices: choices.map(toChoice),
    }
  })
}
