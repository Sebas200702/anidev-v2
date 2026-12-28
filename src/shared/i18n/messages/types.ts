/** Forms of a counted message; `other` covers what a language does not split. */
export interface PluralMessage {
  zero?: string
  one?: string
  two?: string
  few?: string
  many?: string
  other: string
}

export type Messages = Record<string, string | PluralMessage>

/** Same keys and kinds as the English source. */
export type Translation<T extends Messages> = {
  [K in keyof T]: T[K] extends string ? string : PluralMessage
}
