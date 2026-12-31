/**
 * The researcher, when the plan calls it: our own lines lack what this kind of
 * news asks for. It gets no page text. Without an answer, our lines stand.
 *
 * @module domains/news/services/composer/research
 */
import { researchNews } from '@ai/agents/news-researcher'
import { selectSkill } from '@ai/skills/news'
import { findSubject } from '@news/services/subject-lookup'
import type { StoryInput } from '@news/utils/story-input'
import { PREMISE } from '@news/utils/story-input/premise'
import { wordsOf } from '@news/utils/source-claims/words'
import { logger } from '@utils/logger-util'
import type { Ledger } from './ledger'
import type { Lookups } from './lookups'

export interface Asked {
  title: string
  story: StoryInput
  looked: Lookups
  /** Every catalog line code has. */
  lines: readonly { text: string }[]
  pages: readonly string[]
  ledger: Ledger
  /** Only to measure it: the plan has it off. */
  isOn?: boolean
}

/** A death needs the works of the person, anything else the premise. */
const hasDossier = (skill: string, lines: Asked['lines']) =>
  lines.some(({ text }) =>
    skill === 'obituary'
      ? text.includes('background): work:')
      : text.startsWith(PREMISE)
  )

const isKnown = async (name: string | null) => {
  if (!name) return false
  try {
    return (await findSubject({ name })).length > 0
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Catalog not searched')
    return false
  }
}

const tools = async () => {
  // Loaded on use: whoever only composes needs no catalog of the site.
  const [news, { searchCatalogTool }] = await Promise.all([
    import('@news/tools'),
    import('@search/tools'),
  ])
  return [
    news.findSubjectTool,
    news.workDossierTool,
    news.personDossierTool,
    news.checkFactsTool,
    searchCatalogTool,
  ]
}

/** Of a sure entry, or of a work whose title the pages give. */
const isUsable = (
  facts: { entry: string; text: string }[],
  sure: string | null,
  pages: readonly string[]
) => {
  const read = ` ${pages.flatMap(wordsOf).join(' ')} `
  const named = new Set(
    facts
      .filter(({ entry, text }) => {
        const [, title = ''] = /^title: ([^,]+)/.exec(text) ?? []
        const words = wordsOf(title).join(' ')
        return /^(anime|manga):/.test(entry) && words && read.includes(words)
      })
      .map(({ entry }) => entry)
  )
  return facts.filter(({ entry }) => entry === sure || named.has(entry))
}

/** @returns Catalog lines to add; never throws */
export const research = async ({
  title,
  story,
  looked,
  lines,
  pages,
  ledger,
  isOn,
}: Asked): Promise<{ text: string }[]> => {
  const skill = selectSkill(story.events)
  const name = story.work ?? story.eventName
  const isMissing = !hasDossier(skill.name, lines)
  const isRun = ledger.decide('researcher', {
    ...(isOn && { isResearcherOn: isOn }),
    hasDossier: !isMissing,
    isInCatalog: isMissing && (!!looked.subject || (await isKnown(name))),
  })
  if (!isRun) return []
  try {
    const { subject } = looked
    const result = await researchNews(
      {
        title: title.slice(0, 300),
        facts: story.input.facts
          .map(({ text }) => text.slice(0, 200))
          .slice(0, 30),
        ...(subject && {
          subject: { ...subject, name: name ?? '', match: 'sure' as const },
        }),
        background: skill.research,
      },
      { tools: await tools() }
    )
    const usage = result.ok ? result.usage : (result.error?.usage ?? {})
    ledger.note('researcher', {
      requests: result.ok ? result.requests : (result.error?.requests ?? 0),
      tokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0),
      changed: 0,
    })
    if (!result.ok) return []
    const found = result.output.subject
    const sure = found?.match === 'sure' ? `${found.type}:${found.id}` : null
    return isUsable(result.output.facts, sure, pages).map(({ text }) => ({
      text: text.startsWith('premise: ')
        ? `${PREMISE}${name}: ${text.slice(9)}`
        : `Our catalog (background): ${text}`,
    }))
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Research failed')
    return []
  }
}
