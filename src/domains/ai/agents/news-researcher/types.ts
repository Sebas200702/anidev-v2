/**
 * @module domains/ai/agents/news-researcher/types
 */

export interface ResearchSubject {
  /** `anime`, `manga`, `staff`, `character`, or a catalog of the search. */
  type: string
  id: number
  match: 'sure' | 'possible'
}

export interface ResearchInput {
  /** The headline of the feed. */
  title: string
  /** Labelled facts of the feeds; never text of a page. */
  facts: string[]
  /** What code already found. */
  subject?: ResearchSubject & { name: string }
  /** The `research` part of the skill of this news. */
  background: string
}

export interface ResearchFact {
  /** `anime:63188` */
  entry: string
  /** A line a tool answered in this run, as it answered it. */
  text: string
}

export interface Dossier {
  subject: ResearchSubject | null
  facts: ResearchFact[]
}
