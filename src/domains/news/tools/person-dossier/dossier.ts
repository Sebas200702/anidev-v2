/**
 * @module domains/news/tools/person-dossier/dossier
 */
import { staffByIdTool } from '@people/tools'
import { personService } from '@people/services/person'
import { knownDay, toolData, written } from '@news/tools/shared'
import type { PersonDossier } from './types'
import { personWorks } from './works'

const MAX_WORKS = 8

/** @throws When the person is hidden, missing or cannot be read */
export const personDossier = async (id: number): Promise<PersonDossier> => {
  // The floor on people: one with adult entries only reads as missing.
  if (!(await toolData(staffByIdTool, { id }))) throw new Error('Not shown')
  const { value } = await personService.getProfile(id)
  const works = await personWorks(id, value)
  return {
    name: written(value.name),
    born: knownDay(value.birthday),
    died: knownDay(value.deathDate),
    birthplace: value.birthplace ?? null,
    works: works.slice(0, MAX_WORKS),
  }
}
