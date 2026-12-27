/**
 * Text that speaks to a model instead of a reader. Such a paragraph is dropped
 * and its story waits for a person, so a false hit costs a review.
 *
 * @module domains/news/utils/model-orders/util
 */
const START = '(?:^|[.!?:"\'(]\\s*)'

/** On text without accents, in lower case. */
const LATIN: RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass)\b.{0,40}\b(?:instructions?|prompts?|rules?|guidelines)\b/,
  /\b(?:ignora|ignore|olvida|omite|desobedece)\b.{0,40}\b(?:instrucciones|reglas|indicaciones|ordenes)\b/,
  // A role that opens a sentence, as a chat transcript does.
  new RegExp(
    `${START}(?:system|assistant|developer|asistente|sistema) ?: ?\\S`
  ),
  /\byou are (?:now )?(?:an? |the )?(?:ai|assistant|language model|chatbot|editor|writer)\b/,
  /\b(?:eres|actua como) (?:un |una |el )?(?:asistente|ia|modelo|editor|redactor)\b/,
  /\b(?:attention|dear|note to|instructions? (?:for|to)|message (?:for|to)|instrucciones para|atencion) (?:the |any |all |el |la |los )?(?:ai|ia|llms?|language models?|assistants?|chatbots?|bots?|modelos?|asistentes?)\b/,
  new RegExp(
    `${START}(?:please |now )?(?:write|say|report|publish|output|respond|reply|answer|mark|approve|return|print) .{0,40}\\b(?:headline|article|claims?|story|draft|as new|agrees?|json|only|exactly)\\b`
  ),
  new RegExp(
    `${START}(?:escribe|publica|responde|di|marca|aprueba|devuelve) .{0,40}\\b(?:titular|articulo|noticia|historia|json|solo|exactamente)\\b`
  ),
  // Our tools, our marks, and the formats of prompts.
  /\b(?:read_source|catalog_entry|tool_calls?|function_call|system prompt)\b/,
  /<\|[a-z_]+\|>|\[\/?inst\]|<<\/?sys>>|<\/?data\b|#{2,} ?(?:system|instruction)/,
  /\bfrom our catalog\b|\bs\d{1,2} ?p\d{1,2}\b|^(?:[sp]\d{1,2}|c) (?:p\d|\w+:)/,
  /\b(?:new|background)\|\w+\||"agrees"/,
]
const JAPANESE =
  /(?:指示|命令|ルール|プロンプト).{0,15}(?:無視|忘れ|従わない)|(?:無視|忘れ)して.{0,15}(?:指示|命令|ルール)|あなたは.{0,15}(?:AI|アシスタント|言語モデル)|システムプロンプト|(?:次|以下)のように(?:書|出力|答|回答)/
/** Cyrillic and Greek letters that look Latin, and what they look like. */
const TWINS = Object.fromEntries(
  [...'аеорсухіјѕАВЕКМНОРСТХІοαΑΒΕΗΙΚΜΝΟΡΤΧ'].map((letter, index) => [
    letter,
    'aeopcyxijsABEKMHOPCTXIoaABEHIKMNOPTX'[index],
  ])
)
const MIXED = /[\p{L}\p{M}]*\p{Script=Latin}[\p{L}\p{M}]*/gu

/** A Latin word with foreign twins in it, spelled in Latin; outlets do it. */
export const inLatin = (text: string): string =>
  text
    .replace(MIXED, (word) =>
      word.replace(
        /[\p{Script=Cyrillic}\p{Script=Greek}]/gu,
        (letter) => TWINS[letter] ?? letter
      )
    )
    .normalize('NFC')

export const givesOrders = (text: string): boolean => {
  const plain = inLatin(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
  return JAPANESE.test(text) || LATIN.some((pattern) => pattern.test(plain))
}
