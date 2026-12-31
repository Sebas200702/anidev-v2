/**
 * An edited article as a draft: its flags are judged against the paragraphs it
 * cites.
 *
 * @module domains/news/services/composer/page-build
 */
import { checkPageArticle, toModelDraft } from '@news/mappers/news-draft'
import type { NewsDraft } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'
import { withYears } from '@news/utils/support'
import { logger } from '@utils/logger-util'
import { lostSources } from './attributed'
import { namesOf } from './names'
import { placesOf } from './places'
import { guessedPronouns } from './pronouns'
import { settleFlags } from './settle'
import type { PageDraft, StorySources } from './sources'
import type { Trimmed } from './trim'

/** `S1P2` of a page, `C1` of the catalog lines. */
const citedBy = (
  places: string[],
  { pages }: StorySources,
  catalog: PageDraft['catalog']
): string =>
  places
    .map((id) => {
      const [, page, at, line] = /^S(\d+)P(\d+)$|^C(\d+)$/.exec(id) ?? []
      if (line) return catalog[Number(line) - 1]?.text ?? ''
      const found = pages.find(({ number }) => number === Number(page))
      return found?.paragraphs[Number(at) - 1] ?? ''
    })
    .join('\n')

/** The paragraphs, a bare day with the year of its page. */
export const datedOf = ({ pages }: StorySources) =>
  pages.flatMap(({ paragraphs, date }) =>
    paragraphs.map((text) => withYears(text, date))
  )

export const builtDraft = (
  story: StoryInput,
  sources: StorySources,
  { catalog, modelName }: PageDraft,
  trimmed: Trimmed
): NewsDraft | null => {
  sources.ledger?.cut(...trimmed.cuts)
  const body = trimmed.article.body.map(({ places, ...part }) => ({
    ...part,
    factIds: places,
  }))
  try {
    const places = placesOf(sources.pages, catalog)
    const draft = toModelDraft(
      story,
      { ...trimmed.article, body },
      (checked) =>
        checkPageArticle(story.input, sources.pages, catalog, checked),
      new Set(places.map(({ id }) => id))
    )
    const paragraphs = sources.pages.flatMap((page) => page.paragraphs)
    const settled = settleFlags(
      { ...draft, modelName },
      {
        paragraphs: body.map(({ factIds }) =>
          citedBy(factIds, sources, catalog)
        ),
        // A bare day has the year of its page.
        pages: datedOf(sources),
        titles: namesOf(story),
      },
      story
    )
    const checkFlags = [
      ...settled,
      ...guessedPronouns({ ...draft, modelName }, paragraphs),
      ...lostSources({ ...draft, modelName }, paragraphs),
      ...trimmed.flags,
    ]
    return { ...draft, checkFlags, modelName }
  } catch (error) {
    logger.warn({ err: error }, 'News model draft does not fit the body')
    return null
  }
}
