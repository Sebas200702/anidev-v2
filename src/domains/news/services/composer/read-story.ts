/**
 * What reading a story on its source pages answers.
 *
 * @module domains/news/services/composer/read-story
 */
import type { PageArticle } from '@ai/agents/news-author'
import type { SourcePage } from '@ai/tools'
import type { FactSubject } from '@news/tools/check-facts/types'
import type { Heard, SeenPage } from '@news/utils/evidence'
import type { StoryInput } from '@news/utils/story-input'
import type { Ledger } from './ledger'

/** The article the reading wrote, and the catalog lines it was given. */
export interface PageDraft {
  written: PageArticle
  catalog: { text: string }[]
  /** `provider/model` */
  modelName: string
}

export interface StorySources {
  /** What each step of the newsroom spent. */
  ledger?: Ledger
  /** The entry that is surely the one of the news. */
  subject?: FactSubject
  pages: SourcePage[]
  /** The pages as read, by address: in memory only. */
  seen?: SeenPage[]
  /** What the readers answered. */
  heard?: Heard[]
  /** Unless a person has to write from the facts. */
  article?: PageDraft
}

export interface ReadStory {
  built: StoryInput
  /** `null`: no page was read with an answer, so a person decides. */
  sources: StorySources | null
  isSuspicious: boolean
  /** A model failed on its pages and will be asked again later. */
  isWaiting?: boolean
  /** The page was read, and code did not accept what was read. */
  isUnaccepted?: boolean
  /** Its pages had their request: no model writes it again. */
  isAnswered?: boolean
  /** The pages hold enough for an article, whatever the labelled facts. */
  isFull?: boolean
}

export const unread = (
  built: StoryInput,
  more: Omit<Partial<ReadStory>, 'built' | 'sources'> = {},
  /** Why, when there was a page to read. */
  reason?: string
): ReadStory => ({
  isSuspicious: false,
  ...more,
  built: {
    ...built,
    main: {
      ...built.main,
      isConfirmed: false,
      why: reason || built.main.why || 'No model confirmed it on a source page',
    },
  },
  sources: null,
})
