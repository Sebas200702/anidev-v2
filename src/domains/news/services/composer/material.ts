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
import type { NewsEntityType } from '@news/types'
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

export const loadMaterial = async (
  story: StoryRecord
): Promise<StoryMaterial> => ({
  type: story.type,
  signals: story.signals,
  entries: await Promise.all(
    story.links.map(async (link) => ({
      ...link,
      data: await readTool(TOOLS[link.type], link.id),
    }))
  ),
})
