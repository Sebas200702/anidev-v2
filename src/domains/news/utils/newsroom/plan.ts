/**
 * Which agents a story needs, decided by code from its state. Not every story
 * needs them all: the smallest flow is one request, the author. Pure.
 *
 * A draft never publishes itself without the checker: the gate holds any
 * without a second reading, so skipping it here only saves the request.
 *
 * @module domains/news/utils/newsroom/plan
 */
export interface StoryState {
  /** Too few facts and no page to read. */
  isThin: boolean
  /** `RESEARCHER_ON`, unless a measurement asks for it. */
  isResearcherOn?: boolean
  /** The dossier code made has what the kind of news asks for. */
  hasDossier: boolean
  /** The catalog knows the person or work at all. */
  isInCatalog: boolean
  /** Sentences code or the checker marked that an edit can fix. */
  marked: number
  /** The article has no request or edit left. */
  isSpent: boolean
  /** Sentences no page says word for word. */
  open: number
}

export type Agent = 'researcher' | 'author' | 'editor' | 'checker'
export type Planned = Record<Agent, { isRun: boolean; why: string }>

const run = (why: string) => ({ isRun: true, why })
const skip = (why: string) => ({ isRun: false, why })

/**
 * Off until a measurement shows that its background makes better articles: the
 * dossier code makes costs no request.
 */
export const RESEARCHER_ON = false

const researcher = (state: StoryState) => {
  if (!state.isResearcherOn) return skip('off')
  if (state.isThin) return skip('too-thin')
  if (state.hasDossier) return skip('dossier-enough')
  if (state.isSpent) return skip('budget')
  return state.isInCatalog ? run('background-missing') : skip('not-in-catalog')
}

const editor = ({ marked, isSpent }: StoryState) => {
  if (!marked) return skip('nothing-marked')
  return isSpent ? skip('budget') : run('marked')
}

/** Of a draft for a person; one that publishes itself is always read whole. */
const checker = ({ isThin, open, isSpent }: StoryState) => {
  if (isThin) return skip('too-thin')
  if (!open) return skip('nothing-open')
  return isSpent ? skip('budget') : run('open-sentences')
}

const author = ({ isThin, isSpent }: StoryState) => {
  if (isThin) return skip('too-thin')
  return isSpent ? skip('budget') : run('readable')
}

export const planSteps = ({
  isResearcherOn = RESEARCHER_ON,
  ...known
}: StoryState): Planned => {
  const state = { ...known, isResearcherOn }
  return {
    researcher: researcher(state),
    author: author(state),
    editor: editor(state),
    checker: checker(state),
  }
}
