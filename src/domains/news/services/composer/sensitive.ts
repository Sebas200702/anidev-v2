/**
 * Whether what was written for a story tells grave news of somebody: read
 * whole, before anything was taken out of it.
 *
 * @module domains/news/services/composer/sensitive
 */
import type { NewsDraft } from '@news/types'
import { sensitiveIn } from '@news/utils/support/sensitive'
import type { ReadStory } from './sources'
import { textsOf } from './texts'

/** The answer of the author as it came, its places aside. */
const authoredIn = ({ sources }: ReadStory) => {
  const { headline, standfirst, body = [] } = sources?.article?.written ?? {}
  return {
    titles: [headline, ...body.map(({ subheading }) => subheading)],
    prose: [standfirst, ...body.map(({ text }) => text)],
  }
}

const filled = (texts: (string | null | undefined)[]) =>
  texts.filter((text): text is string => !!text)

/** @returns The first grave sentence, backed by a page or not, or `null` */
export const sensitiveOf = (
  read: ReadStory,
  draft: Pick<NewsDraft, 'title' | 'standfirst' | 'body'>
): string | null => {
  const pages = read.sources?.pages.flatMap((page) => page.paragraphs) ?? []
  const raw = authoredIn(read)
  const headings = draft.body.flatMap((block) =>
    block.type === 'heading' ? [block.text] : []
  )
  const titles = filled([draft.title, ...headings, ...raw.titles])
  const body = draft.body.filter(({ type }) => type !== 'heading')
  const prose = filled([
    ...textsOf({ ...draft, title: '', body }),
    ...raw.prose,
  ])
  return (
    sensitiveIn(titles, read.built, pages, true) ??
    sensitiveIn(prose, read.built, pages)
  )
}
