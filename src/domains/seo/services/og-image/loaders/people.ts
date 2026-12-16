/**
 * Loaders of the character and staff cards.
 *
 * @module domains/seo/services/og-image/loaders/people
 * @remarks Kicker, subtitle and stat box come from the page's own hero
 * builders. The page sections (role, per-work counts, banner) are not
 * loaded: they cost extra queries, and the builders degrade without them.
 */
import {
  getCharacterKicker,
  getCharacterStat,
} from '@people/components/character-details/helpers'
import {
  getPersonKicker,
  getPersonStat,
  getPersonSubtitle,
} from '@people/components/person-details/helpers'
import { characterService, personService } from '@people/services'
import { formatPersonName } from '@utils/person-name'
import { cleanFacts, countFact, orNotFound } from './helpers'
import type { OgSource } from './types'

/** A Latin subtitle; the cards carry no CJK font. */
const latin = (text: string | undefined): string | undefined =>
  text && !/[぀-ヿ㐀-鿿가-힯]/.test(text) ? text : undefined

/** Character card data. */
export const loadCharacterSource = async (id: number): Promise<OgSource> => {
  const { value: profile } = await orNotFound(() =>
    characterService.getProfile(id)
  )
  return {
    title: formatPersonName(profile.name),
    kicker: getCharacterKicker(undefined),
    facts: cleanFacts([
      profile.gender,
      countFact(profile.voiceActors.length, 'voice language'),
    ]),
    stat: getCharacterStat(profile, null),
    posterUrl: profile.imageUrl,
    avatarUrls: profile.voiceActors.flatMap(({ actors }) =>
      actors.slice(0, 1).map(({ imageUrl }) => imageUrl)
    ),
    shape: 'portrait',
  }
}

/** Staff / voice actor card data. */
export const loadStaffSource = async (id: number): Promise<OgSource> => {
  const { value: person } = await orNotFound(() => personService.getProfile(id))
  const credits = person.counts.animeCredits + person.counts.mangaCredits
  return {
    title: formatPersonName(person.name),
    kicker: getPersonKicker(person, null),
    subtitle: latin(getPersonSubtitle(person, null)?.text),
    facts: cleanFacts([
      countFact(person.counts.voices, 'voice role'),
      countFact(credits, 'staff credit'),
      countFact(person.favorites, 'favorite'),
    ]),
    stat: getPersonStat(person, null),
    posterUrl: person.imageUrl,
    stats: { credits, voices: person.counts.voices },
    shape: 'round',
  }
}
