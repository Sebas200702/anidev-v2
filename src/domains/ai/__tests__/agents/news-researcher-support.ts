import { researchNews } from '@ai/agents/news-researcher'
import type { AiTool } from '@lib/ai'

export const tool = (name: string, answer: string): AiTool => ({
  name,
  description: name,
  inputSchema: {},
  call: async () => answer,
})
export const block = (...lines: string[]) =>
  `<data id="ab" source="t">\n${lines.join('\n')}\n</data id="ab">`
export const tools = [
  tool('find_subject', block('sure staff 4735 Hideshi Hino (born 1946)')),
  tool('work_dossier', block('format: Manga', 'magazine: Comet')),
  tool('person_dossier', block('work: manga 5 Akai Hebi (1983), Story')),
  tool('check_facts', block('1 contradicted born: catalog has 1946')),
  tool(
    'search_catalog',
    '<data source="search_catalog">\n{"list":[{"id":9,"name":"Comet"}]}\n</data>'
  ),
]
export const input = {
  title: 'Creator Dies',
  facts: ['died|2026-12-21'],
  background: 'Look up the person.',
}

/** A model that makes these calls and then picks these lines. */
export const model =
  (calls: [string, object][], picked: object) =>
  async (
    _spec: unknown,
    _input: unknown,
    { tools: given }: { tools: AiTool[] }
  ) => {
    const seen: string[] = []
    for (const [name, asked] of calls) {
      seen.push((await given.find((t) => t.name === name)?.call(asked)) ?? '')
    }
    return { ok: true, output: picked, seen }
  }
export const ask = (more = {}) => researchNews({ ...input, ...more }, { tools })
