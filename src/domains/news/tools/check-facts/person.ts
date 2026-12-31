/**
 * The catalog values of a person or a character, behind the floor of their
 * `*_by_id` tools.
 *
 * @module domains/news/tools/check-facts/person
 */
import { personService } from '@people/services/person'
import { characterService } from '@people/services/character'
import { characterByIdTool, staffByIdTool } from '@people/tools'
import { knownDay, toolData } from '@news/tools/shared'
import { EMPTY } from './entry'
import type { EntryFacts } from './types'

const page = { page: 1, limit: 100 }

export const staffEntry = async (id: number): Promise<EntryFacts> => {
  if (!(await toolData(staffByIdTool, { id }))) throw new Error('Not shown')
  const [{ value }, manga, anime, voices] = await Promise.all([
    personService.getProfile(id),
    personService.getCredits(id, { ...page, medium: 'manga' }),
    personService.getCredits(id, { ...page, medium: 'anime' }),
    personService.getVoices(id, { ...page, language: 'Japanese' }),
  ])
  const works = [
    ...manga.value.list,
    ...anime.value.list,
    ...voices.value.list.flatMap((v) => v.anime),
  ]
  return {
    ...EMPTY,
    type: 'staff',
    born: knownDay(value.birthday),
    died: knownDay(value.deathDate),
    works: works.flatMap((w) => [w.title, w.titleEnglish ?? []].flat()),
    // Their own voice: the claim names the role alone.
    voices: voices.value.list.map(({ character }) => ({
      character: character.name,
      actors: [character.name],
    })),
  }
}

export const characterEntry = async (id: number): Promise<EntryFacts> => {
  if (!(await toolData(characterByIdTool, { id }))) throw new Error('Not shown')
  const { value } = await characterService.getProfile(id)
  const actors = value.voiceActors
    .filter(({ language }) => language === 'Japanese')
    .flatMap((group) => group.actors.map(({ name }) => name))
  return {
    ...EMPTY,
    type: 'character',
    voices: [{ character: value.name, actors }],
  }
}
