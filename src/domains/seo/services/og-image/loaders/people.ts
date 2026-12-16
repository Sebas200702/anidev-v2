/**
 * Loaders of the character and staff cards.
 *
 * @module domains/seo/services/og-image/loaders/people
 */
import { characterService, personService } from '@people/services'
import { formatPersonName } from '@utils/person-name'
import { cleanFacts, countFact, orNotFound } from './helpers'
import type { OgSource } from './types'

/** Character card data. */
export const loadCharacterSource = async (id: number): Promise<OgSource> => {
  const { value: profile } = await orNotFound(() =>
    characterService.getProfile(id)
  )
  return {
    title: formatPersonName(profile.name),
    facts: cleanFacts([
      profile.gender,
      countFact(profile.favorites, 'favorite'),
      countFact(profile.voiceActors.length, 'voice language'),
    ]),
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
    facts: cleanFacts([
      countFact(person.counts.voices, 'voice role'),
      countFact(credits, 'staff credit'),
      countFact(person.favorites, 'favorite'),
    ]),
    posterUrl: person.imageUrl,
    stats: { credits, voices: person.counts.voices },
    shape: 'portrait',
  }
}
