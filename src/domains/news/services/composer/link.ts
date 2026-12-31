/**
 * Links a story whose entry the scraper could not choose: among its
 * candidates, or by looking up in the catalog what the news names.
 *
 * @module domains/news/services/composer/link
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { findSubject, type SubjectMatch } from '@news/services/subject-lookup'
import { isUsableLink } from '@news/utils/news-links'
import {
  candidateRefs,
  catalogSubject,
  type CandidateRef,
  chooseCandidate,
  type Subject,
} from '@news/utils/story-candidates'
import { mergeFacts } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'

export interface LinkedStory {
  story: StoryRecord
  /** The entries it could be about, when none was linked. */
  unclear?: string
}

/** Each person the news names, or its work under all its titles. */
const ask = async (subject: Subject): Promise<SubjectMatch[]> => {
  const [name, ...names] = subject.names
  if (subject.kind === 'work') {
    return findSubject({ name, kind: 'work', hints: { names } })
  }
  const all = await Promise.all(
    subject.names.map((who) =>
      findSubject({ name: who, kind: 'person', hints: subject })
    )
  )
  return all.flat()
}

/**
 * Works are searched only when the scraper gave no candidate. A catalog that
 * cannot be read links nothing.
 */
const searchFor = async (story: StoryRecord, hasCandidates: boolean) => {
  const subject = catalogSubject(story.signals, story.type)
  if (!subject || (subject.kind === 'work' && hasCandidates)) return null
  try {
    return { kind: subject.kind, found: await ask(subject) }
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Catalog not searched')
    return null
  }
}

const link = async (
  story: StoryRecord,
  entry: Parameters<typeof newsDraftRepository.linkMain>[1],
  isSure = false
): Promise<LinkedStory> => {
  const isStored = await newsDraftRepository.linkMain(story.id, entry, isSure)
  // Read again: the draft is judged by the links it was written with.
  const linked = isStored ? await newsDraftRepository.readStory(story.id) : null
  return { story: linked ?? story }
}

const namesakes = ([first, ...others]: SubjectMatch[]) =>
  `${others.length + 1} people in the catalog are named ${first.name}: the sources do not say which`

export const linkStory = async (story: StoryRecord): Promise<LinkedStory> => {
  const isLinked = story.links.some((one) => one.isMain && isUsableLink(one))
  if (isLinked) return { story }
  let refs: CandidateRef[] = candidateRefs(story.signals, story.links)
  const search = await searchFor(story, refs.length > 0)
  if (search?.kind === 'person' && search.found.length) {
    if (search.found.length > 1) {
      return { story, unclear: namesakes(search.found) }
    }
    const [{ type, id, match }] = search.found
    return link(story, { type, id }, match === 'sure')
  }
  if (search?.kind === 'work') {
    refs = search.found.map(({ type, id }) => ({ type, id }) as CandidateRef)
  }
  if (refs.length === 0) return { story }
  const { found, kin } = await newsDraftRepository.readCandidates(refs)
  const choice = chooseCandidate(mergeFacts(story.signals), refs, found, kin)
  if (!choice) return { story }
  if ('unclear' in choice) return { story, unclear: choice.unclear }
  return link(story, choice.entry)
}
