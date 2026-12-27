/**
 * Filler and invented claims seen in trial drafts.
 *
 * @module domains/ai/agents/news-writer/check-draft/phrases
 */

/** Each group is one claim: a fact that says any of it allows all of it. */
const GROUPS = [
  ['oficialmente', 'officially'],
  ['inmediatamente', 'immediately'],
  ['manteniendo la continuidad'],
  ['continuidad creativa', 'creative continuity'],
  ['se mantiene intacto', 'remains intact'],
  ['fans can look forward', 'los fans pueden esperar'],
  ['muy esperad', 'highly anticipated', 'long-awaited', 'esperado regreso'],
  ['los fans', 'los seguidores', 'fans are', 'fans will'],
  ['mantendrá a', 'mantendra a', 'will retain'],
  [
    'nuestro catálogo',
    'nuestro catalogo',
    'según el catálogo',
    'our catalog',
    'according to the catalog',
  ],
  ['próximamente', 'soon'],
  ['cierre definitivo', 'forma definitiva', 'for good'],
  ['according to a report', 'according to reports', 'reportedly'],
  ['applies to the work', 'is associated with', 'used in the catalog'],
  ['additional context', 'without additional', 'no further details'],
  ['sus puertas'],
  ['conformado por'],
  ['sumando un total'],
  ['la cual fue'],
  ['sin duda', 'promete', 'stay tuned'],
]

export const stockPhrases = (text: string, known: string): string[] => {
  const lower = text.toLowerCase()
  const facts = known.toLowerCase()
  return GROUPS.filter((group) => !group.some((p) => facts.includes(p)))
    .flatMap((group) =>
      group.map((phrase) => ({ at: lower.indexOf(phrase), phrase }))
    )
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(({ at, phrase }) => text.slice(at, at + phrase.length))
}
