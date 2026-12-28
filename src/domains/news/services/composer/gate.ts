/**
 * Judges a draft with its second reader, adds its artwork and catalog lists,
 * and builds what decides, inside the storing transaction, whether it
 * publishes itself. A draft for a person keeps every sentence, marked.
 *
 * @module domains/news/services/composer/gate
 */
import { env } from '@config/env'
import type {
  Evidence,
  GateOptions,
  StoryRecord,
} from '@news/repositories/news-draft'
import type { NewsDraft } from '@news/types'
import { illustrate } from '@news/utils/illustrate'
import { newsDoubts } from '@news/utils/news-doubts'
import { isSureLink } from '@news/utils/news-links'
import { pickArtwork } from '@news/utils/pick-artwork'
import { pruneStory } from '@news/utils/prune-draft'
import { NEWS_LANGUAGE } from '@news/utils/story-input'
import { cutNote } from './cut-note'
import { artworkOf, chosenNote, contextOf } from './extras'
import { markOf } from './mark'
import type { Judged } from './read-alone'
import { secondLook } from './second-look'
import { sensitiveOf } from './sensitive'
import type { ReadStory } from './sources'
import { hasNoEntry } from './sure-links'

/** What the stored row has to still be for the draft to replace it. */
const seenOf = (story: StoryRecord) => ({
  shown: story.shown,
  mark: markOf(story),
})

export const prepare = async (
  story: StoryRecord,
  read: ReadStory,
  written: NewsDraft,
  canPublish: boolean,
  unclearEntry?: string
) => {
  const { built, sources, isSuspicious } = read
  const art = await artworkOf(story)
  const context = await contextOf(story)
  const paragraphs = sources?.pages.flatMap((page) => page.paragraphs) ?? null
  const pruned = pruneStory(written, built, paragraphs)
  const isAutoOn = env.NEWS_AUTO_PUBLISH === 'true'
  const isUnattended = canPublish && isAutoOn
  const sensitive = isUnattended ? sensitiveOf(read, written) : null
  // Added at the end, so doubts keep their blocks.
  const illustrated = (draft: NewsDraft): NewsDraft => {
    const count = draft.body.filter((b) => b.type === 'paragraph').length
    const added = [
      ...illustrate(draft.body, built, context),
      ...pickArtwork(art.images, count),
    ]
    return { ...draft, body: [...draft.body, ...added] }
  }
  const known = (draft: NewsDraft) => ({
    draft: illustrated(draft),
    type: story.type,
    events: built.events,
    language: NEWS_LANGUAGE,
    main: built.main,
    hasFailed: art.hasFailed,
    isSuspicious,
    deceased: built.deceased,
    unclearEntry: unclearEntry ?? chosenNote(story, built.subject),
    isUnattended,
    sensitive,
    hasNoEntry: !unclearEntry && hasNoEntry(story),
  })
  // Grave news ends it: no reader is asked.
  const { draft, ...judged }: Judged = sensitive
    ? { draft: written, reading: { status: 'skipped' }, unsupported: [] }
    : await secondLook({
        read,
        draft: written,
        pruned,
        isAutomatic: isUnattended,
      })
  const final = { ...known(draft), ...judged }
  const { reading } = judged
  const isWhole = reading.status === 'read' && reading.isWhole === true
  const decide = (seen: Evidence) => {
    const doubts = newsDoubts({
      ...seen,
      ...final,
      // Holds of the automatic path say nothing about a rewrite.
      isAutoOn: !canPublish || isAutoOn,
      publishedToday: canPublish ? seen.publishedToday : 0,
    })
    // What held it while it was read may be gone when it is stored.
    if (isUnattended && !isWhole && !doubts.length) {
      doubts.push({ code: 'no-reading' })
    }
    // A note for whoever reviews it: by itself it holds nothing.
    return doubts.length ? [...doubts, ...cutNote(sources?.ledger)] : doubts
  }
  /** As far as is known before it is stored. */
  const foreseen = () =>
    decide({
      hasSureMain: story.links.some((link) => link.isMain && isSureLink(link)),
      isAdult: false,
      isStillShown: true,
      publishedToday: 0,
    })
  const options: GateOptions = {
    canPublish,
    isAutomatic: canPublish,
    ...seenOf(story),
  }
  return { draft: final.draft, decide, foreseen, options }
}
