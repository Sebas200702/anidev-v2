/**
 * Characters and the people who play or make them.
 *
 * @module domains/tv/services/tv-entity/people
 */
import { characterService } from '@people/services/character'
import { personService } from '@people/services/person'
import type { PersonVoice } from '@people/types'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import {
  mapRelatedCard,
  TV_RELATED_LIMIT,
  type TvCardData,
} from '@tv/utils/card-data'
import { tvEntityHref } from '@tv/utils/tv-href'
import type { TvEntity } from './service'

const FIRST = { page: 1, limit: TV_RELATED_LIMIT }

export const loadCharacter = async (
  malId: number,
  locale?: Locale
): Promise<TvEntity> => {
  const t = translator(locale)
  const catalog = catalogDictionary(locale)
  const [{ value: profile }, { value: works }] = await Promise.all([
    characterService.getProfile(malId),
    characterService.getAppearances(malId, FIRST),
  ])
  const worksOf = (medium: 'anime' | 'manga') =>
    works.list
      .filter((work) => work.medium === medium)
      .map((work) =>
        mapRelatedCard(medium, work, catalogLabel(catalog, work.role))
      )
  const voices = profile.voiceActors.flatMap(({ language, actors }) =>
    actors.map((actor): TvCardData => ({
      href: tvEntityHref('staff', actor.staffId),
      title: actor.name,
      imageUrl: actor.imageUrl,
      meta: catalogLabel(catalog, language),
      shape: 'poster',
    }))
  )
  return {
    name: profile.name,
    imageUrl: profile.imageUrl,
    about: profile.about,
    facts: [profile.nameKanji].filter((fact) => fact !== null),
    rails: [
      { title: t('Anime'), items: worksOf('anime') },
      { title: t('Manga'), items: worksOf('manga') },
      { title: t('Voice actors'), items: voices.slice(0, TV_RELATED_LIMIT) },
    ],
  }
}

const mapVoice = ({ character, anime }: PersonVoice): TvCardData => ({
  href: tvEntityHref('character', character.malId),
  title: character.name,
  imageUrl: character.imageUrl,
  meta: anime[0]?.title ?? '',
  shape: 'poster',
})

export const loadPerson = async (
  malId: number,
  locale?: Locale
): Promise<TvEntity> => {
  const t = translator(locale)
  const catalog = catalogDictionary(locale)
  const [{ value: profile }, voices, anime, manga] = await Promise.all([
    personService.getProfile(malId),
    personService.getVoices(malId, FIRST),
    personService.getCredits(malId, { ...FIRST, medium: 'anime' }),
    personService.getCredits(malId, { ...FIRST, medium: 'manga' }),
  ])
  const creditsOf = (medium: 'anime' | 'manga', list: typeof anime) =>
    list.value.list.map((work) =>
      mapRelatedCard(
        medium,
        work,
        work.positions
          .slice(0, 2)
          .map((position) => catalogLabel(catalog, position))
          .join(', ')
      )
    )
  return {
    name: profile.name,
    imageUrl: profile.imageUrl,
    about: profile.about,
    facts: [profile.nameNative].filter((fact) => fact !== null),
    rails: [
      { title: t('Characters'), items: voices.value.list.map(mapVoice) },
      { title: t('Anime'), items: creditsOf('anime', anime) },
      { title: t('Manga'), items: creditsOf('manga', manga) },
    ],
  }
}
