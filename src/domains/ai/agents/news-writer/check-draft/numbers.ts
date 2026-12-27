/**
 * Numbers as digits or words. "one", "un" and "uno" are left out: they are
 * mostly articles.
 *
 * @module domains/ai/agents/news-writer/check-draft/numbers
 */
type Table = Record<string, number>

/** Words in order of value, the first one worth `from`; `|` joins forms. */
const table = (from: number, words: string): Table =>
  Object.fromEntries(
    words
      .split(' ')
      .flatMap((forms, i) => forms.split('|').map((word) => [word, from + i]))
  )

const ES: Table = {
  ...table(
    2,
    'dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno|veintiún veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve treinta'
  ),
  ...table(
    1,
    'primera|primero|primer segunda|segundo tercera|tercero|tercer cuarta|cuarto quinta|quinto sexta|sexto séptima|séptimo octava|octavo novena|noveno décima|décimo undécima|undécimo duodécima|duodécimo'
  ),
}

const EN: Table = {
  ...table(
    2,
    'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
  ),
  ...table(
    1,
    'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'
  ),
}

const TABLES = { es: ES, en: EN }

const TOKEN = /\d+(?:[.,]\d+)*|(?:décim[oa] )?\p{L}+/giu

const numberOf = (token: string, words: Table): number | undefined => {
  const lower = token.toLowerCase()
  if (/^\d/.test(lower)) {
    return Number(lower.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'))
  }
  const [head, tail] = lower.split(' ')
  if (!tail) return words[head]
  const unit = words[tail]
  return unit && unit < 10 ? 10 + unit : words[head]
}

export interface NumberMention {
  value: string
  text: string
  start: number
}

export const readNumbers = (
  text: string,
  language: 'es' | 'en'
): NumberMention[] =>
  [...text.matchAll(TOKEN)].flatMap((match) => {
    const value = numberOf(match[0], TABLES[language])
    return value === undefined
      ? []
      : [{ value: String(value), text: match[0], start: match.index }]
  })
