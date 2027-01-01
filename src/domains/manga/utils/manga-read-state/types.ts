/**
 * Types of the hero read button state.
 *
 * @module domains/manga/utils/manga-read-state/types
 */

/** The fields of a chapter the read button needs. */
export interface ReadChapter {
  id: number | string
  number: number
  pageCount?: number | null
  volume?: number | null
}

/** What the button is: a real link, waiting for the list, or disabled. */
export type ReadState =
  | {
      kind: 'ready'
      chapterId: number | string
      chapterNumber: number
      href: string
      label: string
    }
  | { kind: 'unknown' }
  | { kind: 'empty' }

/** Outcome of {@link awaitChapters}. */
export type AwaitedChapters =
  | { status: 'ready'; chapters: ReadChapter[] }
  | { status: 'empty' }
  | { status: 'pending' }
  | { status: 'error' }

/** Dependencies of {@link awaitChapters}, injectable for tests. */
export interface AwaitChaptersOptions {
  load: () => Promise<{ chapters: ReadChapter[]; pending: boolean }>
  sleep: (ms: number) => Promise<void>
  now?: () => number
  intervalMs?: number
  timeoutMs?: number
}
