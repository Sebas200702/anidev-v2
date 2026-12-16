/**
 * Types of the long-form content page.
 *
 * @module shared/components/content-page/types
 */
import type { ContentSection } from '../prose/types'

/** Props of {@link ContentPage}. */
export interface ContentPageProps {
  /** Mono label above the title, e.g. `Project`. */
  eyebrow: string
  /** The page's single `<h1>`. */
  title: string
  /** One-paragraph summary under the title. */
  lede: string
  /** Japanese name drawn faint behind the title. */
  kanji?: string
  /** Human-readable date, rendered as "Last updated: …". */
  updated?: string
  sections: readonly ContentSection[]
  /** Small discreet note closing the article (e.g. the legal disclaimer). */
  footnote?: string
}

/** One table-of-contents entry. */
export interface TocEntry {
  id: string
  title: string
}
