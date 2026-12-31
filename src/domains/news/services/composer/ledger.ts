/**
 * What each step of the newsroom spent and changed. Its log holds no text.
 *
 * @module domains/news/services/composer/ledger
 */
import type { Reading } from '@ai/agents'
import { type Agent, planSteps, type StoryState } from '@news/utils/newsroom'
import { logger } from '@utils/logger-util'

export type Step = 'researcher' | 'author' | 'editor' | 'checker'

export interface Spent {
  requests: number
  tokens: number
  /** Sentences reworded, dropped or found wrong. */
  changed: number
  /** Which model answered. */
  model?: string
  /** Claim lines of the author no code could read, by reason. */
  dropped?: Reading['dropped']
}

/** A sentence taken out of the draft. */
export interface Cut {
  reason: string
  /** Left out when it is also the page's. */
  text?: string
}

/** Of one article: one edit for each author, or one more for the readers. */
const MAX_REQUESTS = 10
const MAX_EDITS = 2
const READERS = 2

/** Of an article whose pages were read; each step adds what it knows. */
const READABLE: StoryState = {
  isThin: false,
  hasDossier: true,
  isInCatalog: true,
  marked: 0,
  isSpent: false,
  open: 0,
}

export const newLedger = () => {
  const steps: (Spent & { step: Step })[] = []
  const skipped = new Map<Agent, string>()
  const cuts: Cut[] = []
  /** Requests left; everybody else leaves the readers theirs. */
  const left = (agent: Agent) => {
    const spent = steps.reduce((sum, { requests }) => sum + requests, 0)
    return Math.max(
      0,
      MAX_REQUESTS - spent - (agent === 'checker' ? 0 : READERS)
    )
  }
  /** The cap on edits is the editor's own. */
  const isSpent = (agent: Agent) =>
    left(agent) === 0 ||
    (agent === 'editor' &&
      steps.filter(({ step }) => step === 'editor').length >= MAX_EDITS)
  return {
    steps,
    left,
    /** Whoever reworded it: its family may not read it again. */
    editors: () =>
      steps.flatMap(({ step, model }) =>
        step === 'editor' && model ? [model] : []
      ),
    note: (step: Step, spent: Spent) => {
      steps.push({ step, ...spent })
    },
    /** No cut is silent: the reviewer reads what went, and for what. */
    cut: (...gone: Cut[]) => {
      cuts.push(...gone)
    },
    cuts: (): readonly Cut[] => cuts,
    /** Whether an agent runs: nothing else decides it. */
    decide: (agent: Agent, known: Partial<StoryState>): boolean => {
      const state = { ...READABLE, isSpent: isSpent(agent), ...known }
      const { isRun, why } = planSteps(state)[agent]
      if (isRun) skipped.delete(agent)
      else skipped.set(agent, why)
      return isRun
    },
    /** Which agents ran, and why each other one did not: codes only. */
    log: (storyId: number) => {
      const unrun = [...skipped].map(([agent, why]) => ({ agent, why }))
      const cut = cuts.map(({ reason }) => reason)
      logger.info({ storyId, steps, skipped: unrun, cut }, 'News newsroom')
    },
  }
}

export type Ledger = ReturnType<typeof newLedger>
