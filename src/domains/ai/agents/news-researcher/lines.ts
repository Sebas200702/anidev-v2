/**
 * Numbers every line the tools of one run answer. The model picks numbers, so
 * each fact it returns is one a tool gave, with its entry.
 *
 * @module domains/ai/agents/news-researcher/lines
 */
import type { AiTool } from '@lib/ai'
import { lineBlock } from '@ai/tools/line-block'
import type { ResearchFact, ResearchSubject } from './types'

export interface Line extends ResearchFact {
  subject: ResearchSubject | null
}

type Asked = Record<string, unknown>

const FOUND = /^(sure|possible) (anime|manga|staff|character) (\d+) /

/** What a `<data>` block holds: lines, or the JSON of a search. */
const bodyOf = (block: string, asked: Asked): string[] => {
  const inner = block.split('\n').slice(1, -1)
  if (!inner[0]?.startsWith('{')) return inner
  const { list = [] } = JSON.parse(inner.join('\n'))
  return (list as { id: number; name: string | null }[]).flatMap(
    ({ id, name }) => (name ? [`${asked.catalog} ${id} ${name}`] : [])
  )
}

const subjectOf = (
  tool: string,
  asked: Asked,
  text: string
): ResearchSubject | null => {
  const [, match, type, id] = FOUND.exec(text) ?? []
  if (tool === 'find_subject') {
    return id
      ? { type, id: Number(id), match: match as ResearchSubject['match'] }
      : null
  }
  if (tool === 'search_catalog') {
    const [catalog, hit] = text.split(' ')
    return { type: catalog, id: Number(hit), match: 'possible' }
  }
  const of = (asked.subject ?? asked) as { type?: string; id?: number }
  const kind = tool === 'person_dossier' ? 'staff' : of.type
  return kind && of.id ? { type: kind, id: of.id, match: 'possible' } : null
}

/** A line with no entry is an error or an empty answer: no fact. */
export const numbered = (tools: readonly AiTool[]) => {
  const lines: Line[] = []
  const wrapped: AiTool[] = tools.map((tool) => ({
    ...tool,
    call: async (input, context) => {
      const block = await tool.call(input, context)
      // A verdict may hold the very value it denies: never background.
      if (tool.name === 'check_facts') return block
      const asked = (input ?? {}) as Asked
      const shown = bodyOf(block, asked).map((text) => {
        const subject = subjectOf(tool.name, asked, text)
        if (!subject) return text
        const entry = `${subject.type}:${subject.id}`
        lines.push({ entry, text, subject })
        return `${lines.length}| ${text}`
      })
      return shown.length ? lineBlock(tool.name, shown) : block
    },
  }))
  return { tools: wrapped, lines }
}
