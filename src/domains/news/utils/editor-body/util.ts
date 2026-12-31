/**
 * The stored body and warnings of what an editor sent. Pure.
 *
 * @module domains/news/utils/editor-body/util
 */
import { newsBodySchema } from '@news/schemas'
import type { NewsBlock, NewsCheckFlag } from '@news/types'
import type { NewsContent } from './types'

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

const isText = ({ type }: NewsBlock) =>
  type === 'paragraph' || type === 'heading' || type === 'list'

/**
 * The stored body with the editor's words and artwork. Every other block stays;
 * a text block without words goes.
 *
 * @throws {import('zod').ZodError} When the result is not a valid body
 */
export const buildBody = (
  content: NewsContent,
  stored: NewsBlock[]
): NewsBlock[] => {
  const written = new Map(content.blocks.map((b) => [b.from, b.text]))
  const body = stored.flatMap((block, index): NewsBlock[] => {
    if (block.type === 'artwork') return []
    if (block.type === 'catalog' && content.removed?.includes(index)) return []
    if (!isText(block)) return [block]
    const text = written.get(index)
    if (!text) return []
    return block.type === 'list'
      ? [{ type: block.type, items: lines(text) }]
      : [{ ...block, text } as NewsBlock]
  })
  const art = (place: 'opening' | 'inline', mediaId: number): NewsBlock => ({
    type: 'artwork',
    place,
    mediaId,
  })
  if (content.opening) body.push(art('opening', content.opening))
  body.push(...content.inline.map((mediaId) => art('inline', mediaId)))
  return newsBodySchema.parse(body)
}

const words = (body: NewsBlock[]) =>
  body.flatMap((block) => {
    if (block.type === 'list') return [block.type, ...block.items]
    if ('text' in block) return [block.type, block.text]
    return []
  })

export const textChanged = (
  before: { title: string; standfirst: string; body: NewsBlock[] },
  after: { title: string; standfirst: string; body: NewsBlock[] }
): boolean => {
  const all = (of: typeof before) =>
    JSON.stringify([of.title, of.standfirst, ...words(of.body)])
  return all(before) !== all(after)
}

/**
 * Moves each warning to where its block is now. A warning about words that
 * were removed goes with them.
 */
export const remapFlags = (
  flags: NewsCheckFlag[],
  content: NewsContent,
  body: NewsBlock[]
): NewsCheckFlag[] => {
  const written = body.flatMap((block, index) =>
    block.type === 'paragraph' ||
    block.type === 'heading' ||
    block.type === 'list'
      ? [index]
      : []
  )
  const holds = (text: string, flag: NewsCheckFlag) =>
    !flag.text ||
    flag.kind === 'source-conflict' ||
    text.toLowerCase().includes(flag.text.toLowerCase())
  return flags.flatMap((flag): NewsCheckFlag[] => {
    if (flag.block === null) return [flag]
    if (flag.block === 'headline') {
      return holds(content.title, flag) ? [flag] : []
    }
    if (flag.block === 'standfirst') {
      return holds(content.standfirst, flag) ? [flag] : []
    }
    const at = content.blocks.findIndex((block) => block.from === flag.block)
    if (at === -1 || !holds(content.blocks[at].text, flag)) return []
    return [{ ...flag, block: written[at] }]
  })
}
