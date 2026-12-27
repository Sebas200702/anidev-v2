/**
 * @module domains/news/utils/story-input/resolver
 */
import { disagreements, fold } from './clashes'
import type { readSignalFacts } from './signal-facts'

export type Read = ReturnType<typeof readSignalFacts> & { source: string }

export const unique = (values: string[]) => [
  ...new Map(values.map((value) => [fold(value), value])).values(),
]

export const resolver = (reads: Read[]) => {
  const conflicts: string[] = []
  /** `true` when the sources disagree; the doubt is kept. */
  const clash = (
    label: string,
    valuesOf: (read: Read) => (string | null | undefined)[],
    agree: (a: string, b: string) => boolean = (a, b) => fold(a) === fold(b),
    show?: (value: string) => string
  ) => {
    const found = disagreements(
      label,
      reads.map((read) => ({
        source: read.source,
        value: valuesOf(read).filter((v): v is string => !!v),
      })),
      agree,
      show
    )
    conflicts.push(...found)
    return found.length > 0
  }
  return { conflicts, clash }
}

export type Clash = ReturnType<typeof resolver>['clash']
