/**
 * What code looks up in the catalog before any model: the entry that is surely
 * the one of the news, and what our dossier of a person says.
 *
 * @module domains/news/services/composer/lookups
 */
import { findSubject } from '@news/services/subject-lookup'
import type { FactSubject } from '@news/tools/check-facts/types'
import { isSureLink, isUsableLink } from '@news/utils/news-links'
import { aboutValue } from '@news/utils/story-input/about'
import type { StoryInput, StoryMaterial } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'

export interface Lookups {
  /** Only of an entry that is surely the one of the news. */
  subject?: FactSubject
  /** Catalog lines: background. */
  lines: { text: string }[]
}

/** The lines of our person dossier; none when it cannot be read. */
const personLines = async (id: number): Promise<{ text: string }[]> => {
  try {
    // Loaded on use: whoever only composes needs no people of the site.
    const { personDossierTool } = await import('@news/tools/person-dossier')
    const block = await personDossierTool.call({ id })
    const told = block.split('\n').slice(1, -1)
    return told
      .filter((line) => !line.startsWith('{'))
      .map((text) => ({ text: `Our catalog (background): ${text}` }))
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Dossier not read')
    return []
  }
}

/** The one person the catalog surely has under this name. */
const surePerson = async (name: string, about: StoryInput['about']) => {
  const age = aboutValue(about, 'age')
  const hints = {
    died: aboutValue(about, 'died') ?? null,
    age: age ? Number(age) : null,
    knownFor: (about ?? [])
      .filter((fact) => fact.kind === 'knownFor')
      .map((fact) => fact.value),
  }
  const found = await findSubject({ name, kind: 'person', hints })
  return found.find(({ match }) => match === 'sure')?.id
}

export const lookUp = async (
  { entries }: StoryMaterial,
  { events, work, eventName, about }: StoryInput
): Promise<Lookups> => {
  const name = work ?? eventName
  const main = entries.find((entry) => entry.isMain && isUsableLink(entry))
  if (main && isSureLink(main)) {
    const { type, id } = main
    if (type !== 'anime' && type !== 'manga' && type !== 'staff') {
      return { lines: [] }
    }
    // Of a work, the catalog lines of its entry are read already.
    const lines = type === 'staff' ? await personLines(Number(id)) : []
    return { subject: { type, id: Number(id) }, lines }
  }
  // Linking has its own candidates of a work: only a person is searched.
  if (main || !events.includes('death') || !name) return { lines: [] }
  const id = await surePerson(name, about)
  return id
    ? { subject: { type: 'staff', id }, lines: await personLines(id) }
    : { lines: [] }
}
