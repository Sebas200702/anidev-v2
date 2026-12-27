/**
 * Gathers the catalog entries of a story through the tools that already apply
 * the parental floor.
 *
 * @module domains/news/services/composer/material
 */
import type { AiTool } from '@ai/tools'
import { animeByIdTool } from '@anime/tools'
import { mangaByIdTool } from '@manga/tools'
import type { StoryRecord } from '@news/repositories/news-draft'
import { newsSubjectService } from '@news/services/news-subjects'
import { storyContext } from '@news/services/story-context'
import type { NewsEntityType } from '@news/types'
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import type { StoryEntry, StoryMaterial } from '@news/utils/story-input'
import { characterByIdTool, staffByIdTool } from '@people/tools'

const TOOLS: Partial<Record<NewsEntityType, AiTool>> = {
  anime: animeByIdTool,
  manga: mangaByIdTool,
  character: characterByIdTool,
  staff: staffByIdTool,
}

/** A tool answers one `<data>` block around its JSON. */
const readTool = async (
  tool: AiTool | undefined,
  id: number
): Promise<StoryEntry['data']> => {
  if (!tool) return null
  const block = await tool.call({ id })
  const data = JSON.parse(block.slice(block.indexOf('\n') + 1, -8))
  return data.error ? null : data
}

/** The catalog's other titles: "Mobile Suit" is a name of the entry too. */
const withTitles = async (
  link: { type: NewsEntityType; id: number },
  data: StoryEntry['data']
): Promise<StoryEntry['data']> => {
  if (!data || (link.type !== 'anime' && link.type !== 'manga')) return data
  const subject = await newsSubjectService.get({ ...link, isMain: false })
  const { titleEnglish, titleJapanese } = subject ?? {}
  return {
    ...data,
    ...(titleEnglish && { titleEnglish }),
    ...(titleJapanese && { titleJapanese }),
  }
}

export const loadMaterial = async (
  story: StoryRecord
): Promise<StoryMaterial> => ({
  type: story.type,
  signals: story.signals,
  entries: await Promise.all(
    story.links.map(async (link) => {
      const data = await withTitles(
        link,
        await readTool(TOOLS[link.type], link.id)
      )
      // Context only for the surely linked main work.
      const isSure = link.confidence >= LINK_MIN_CONFIDENCE - 1e-6
      const context =
        data && link.isMain && isSure ? await storyContext(link) : null
      return { ...link, data, context }
    })
  ),
})
