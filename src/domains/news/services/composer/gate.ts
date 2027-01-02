/**
 * Judges a draft with its two readers, adds its artwork and catalog lists, and
 * builds what decides, inside the storing transaction, whether it publishes
 * itself. Whatever does not is a person's, with why it waits.
 *
 * @module domains/news/services/composer/gate
 */
import type {
  Evidence,
  GateOptions,
  StoryRecord,
} from '@news/repositories/news-draft'
import type { NewsDraft } from '@news/types'
import { illustrate } from '@news/utils/illustrate'
import { newsDoubts } from '@news/utils/news-doubts'
import { pickArtwork } from '@news/utils/pick-artwork'
import { pruneStory } from '@news/utils/prune-draft'
import { NEWS_LANGUAGE } from '@news/utils/story-input'
import { isAutoOn, mayPublish } from './auto'
import type { Mode } from './blocker'
import { saidOnce } from './said-once'
import { cutNote } from './cut-note'
import { artworkOf, chosenNote, contextOf } from './extras'
import { withFittingTitle } from './headline'
import { withoutGrave } from './lighten'
import { markOf } from './mark'
import { isForAPerson } from './for-a-person'
import { recordOf } from './record-of'
import { secondLook } from './second-look'
import { graveMatter, graveSentences, titlesOf } from './sensitive'
import type { ReadStory } from './sources'
import { withSummary } from './summary'
import { hasNoEntry } from './sure-links'

export const prepare = async (
  story: StoryRecord,
  read: ReadStory,
  written: NewsDraft,
  mode: Mode,
  unclearEntry?: string,
  editorId?: string
) => {
  const { built, sources, isSuspicious } = read
  const art = await artworkOf(story)
  const context = await contextOf(story, [
    built.work,
    built.subject,
    ...(built.entryTitles ?? []),
  ])
  const paragraphs = sources?.pages.flatMap((page) => page.paragraphs) ?? null
  const isUnattended = mayPublish(mode)
  const pages = paragraphs ?? []
  const matter = graveMatter(story, built, pages, titlesOf(read, written))
  // A grave headline of ours holds the draft whole: a person reads it as it is.
  const isGraveTitle = !!matter?.quote && written.title.includes(matter.quote)
  // Before anybody reads it: the stored title gives the address. With a
  // reading not accepted, the labels alone would write the other one.
  const isAsWritten = isGraveTitle || !!read.isUnaccepted
  const titled = withSummary(
    built,
    isAsWritten ? written : withFittingTitle(built, written),
    isAsWritten ? 'labels' : 'unread'
  )
  const pruned = pruneStory(titled, built, paragraphs)
  const graveOf = (draft: NewsDraft) =>
    isUnattended && !matter ? graveSentences(built, draft, pages) : []
  // Beside another matter they are not needed, whoever backs them.
  const lighter = withoutGrave(pruned, titled, graveOf(titled))
  if (lighter) sources?.ledger?.cut(...lighter.cuts)
  // Added at the end, so doubts keep their blocks.
  const illustrated = (draft: NewsDraft): NewsDraft => {
    const count = draft.body.filter((b) => b.type === 'paragraph').length
    const added = [
      ...illustrate(draft.body, built, context),
      ...pickArtwork(art.images, count),
    ]
    return { ...draft, body: [...draft.body, ...added] }
  }
  const known = {
    type: story.type,
    events: built.events,
    isSuspicious,
    grave: matter,
  }
  const looked = await secondLook({
    read,
    draft: lighter?.draft ?? titled,
    pruned,
    mayPublish: isUnattended,
    isHeld:
      mode === 'compose' &&
      isForAPerson({
        ...known,
        isUnattended,
        isConfirmed: built.main.isConfirmed,
      }),
  })
  // No model writes after this: what is doubted below is what is stored.
  const { draft, isChecked, heard, ...judged } = saidOnce(looked)
  const [quote] = graveOf(draft)
  // Whoever it is stored for: what the system would ask of it.
  const [own] = matter ? [] : graveSentences(built, draft, pages)
  const final = {
    draft: illustrated(draft),
    ...known,
    language: NEWS_LANGUAGE,
    main: built.main,
    hasFailed: art.hasFailed,
    deceased: built.deceased,
    unclearEntry: unclearEntry ?? chosenNote(story, built.subject),
    isUnattended,
    grave: quote ? { kind: 'sentence' as const, quote } : matter,
    hasNoEntry: !unclearEntry && hasNoEntry(story),
    ...judged,
  }
  const decide = (seen: Evidence) => {
    const doubts = newsDoubts({
      ...seen,
      ...final,
      // Holds of the automatic path say nothing about a rewrite.
      isAutoOn: mode !== 'compose' || isAutoOn(),
      publishedToday: isUnattended ? seen.publishedToday : 0,
    })
    // Notes for whoever reviews it: by themselves they hold nothing.
    if (!doubts.length) return doubts
    return [
      ...doubts,
      ...(isChecked && !isSuspicious ? [{ code: 'checked' as const }] : []),
      ...cutNote(sources?.ledger),
    ]
  }
  const dry = (seen: Evidence) =>
    newsDoubts({
      ...seen,
      ...final,
      reading: judged.asRead ?? judged.reading,
      isUnattended: true,
      isAutoOn: true,
      grave: own ? { kind: 'sentence', quote: own } : matter,
      publishedToday: 0,
    })
  const options: GateOptions = {
    canPublish: isUnattended,
    shown: story.shown,
    mark: markOf(story),
    dry,
    record: { editorId, ...recordOf(read, final.draft, heard) },
  }
  return { draft: final.draft, decide, options }
}
