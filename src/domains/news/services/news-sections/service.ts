/**
 * What the `catalog` blocks of an article show, read for its main entry when
 * the page is drawn. The same for every visitor.
 *
 * @module domains/news/services/news-sections/service
 */
import { mangaDetailsService } from '@manga/services/manga-detail'
import { synopsisOf } from '@news/utils/illustrate'
import { nameKey } from '@news/utils/story-input/clashes'
import { readSignalFacts } from '@news/utils/story-input/signal-facts'
import { namedVoices, type Voices } from '@news/utils/voices'
import type { NewsBlock, NewsEntity } from '@news/types'
import { logger } from '@utils/logger-util'
import { animeSection, type Listed } from './anime'
import type { ArticleSection, ArticleSections, SectionName } from './types'

/** What the sources say of people: who died, and whether that is the news. */
export interface News {
  /** `news_signal.facts` of the story, as stored. */
  signals: unknown[]
  isObituary?: boolean
}

const PEOPLE = new Set<SectionName>(['cast', 'staff', 'songs'])

type Ref = Pick<NewsEntity, 'type' | 'id'> | null

const readOne = async (
  { type, id }: NonNullable<Ref>,
  name: Exclude<SectionName, 'works'>,
  isListed: Listed,
  isNamed: Voices
): Promise<ArticleSection> => {
  if (type === 'anime') return animeSection(id, name, isListed, isNamed)
  // Of a manga only the synopsis: we list no people of it.
  if (type !== 'manga' || name !== 'synopsis') return {}
  const { value } = await mangaDetailsService.getMangaDetails(id)
  return { text: synopsisOf(value.synopsis) }
}

export const newsSectionService = {
  /**
   * @returns The sections the body asks for that have something to show; a
   * failed read leaves its block out
   */
  async get(
    entry: Ref,
    body: NewsBlock[],
    { signals, isObituary }: News
  ): Promise<ArticleSections> {
    const facts = signals.map(readSignalFacts)
    const asked: SectionName[] = body.flatMap((b) =>
      b.type === 'catalog' ? [b.section] : []
    )
    if (entry?.type === 'staff' && isObituary) asked.push('works')
    if (!entry || asked.length === 0) return {}
    const dead = new Set(facts.flatMap((f) => f.deceased).map(nameKey))
    const isDeath = isObituary || facts.some((f) => f.events.includes('death'))
    const isListed = (name: string) => !dead.has(nameKey(name))
    const isNamed = namedVoices(signals)
    const knownFor = facts.flatMap((f) =>
      f.about.flatMap((a) => (a.kind === 'knownFor' ? [a.value] : []))
    )
    const read = async (name: SectionName) => {
      if (isDeath && PEOPLE.has(name)) return []
      try {
        const found =
          name === 'works'
            ? await (await import('./works')).worksSection(entry.id, knownFor)
            : await readOne(entry, name, isListed, isNamed)
        const isFilled = !!found.text || !!found.rows?.length
        return isFilled ? [[name, found] as const] : []
      } catch (error) {
        const reason = (error as Error).name
        logger.warn({ reason, entry }, 'News section not read')
        return []
      }
    }
    const all = await Promise.all([...new Set(asked)].map(read))
    return Object.fromEntries(all.flat())
  },
}
