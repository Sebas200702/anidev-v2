/**
 * @module domains/news/utils/news-subject-name/util
 * @remarks Visible names are Romaji with `data-title-en` / `data-title-ja`,
 * swapped in the browser like every title on the site. Text the browser does
 * not swap (alt texts, the trailer caption) takes what most viewers see.
 */
import type { NewsSubject } from '@news/services/news-subjects'

export const displayName = (
  subject: Pick<NewsSubject, 'name' | 'titleEnglish'>
): string => subject.titleEnglish?.trim() || subject.name
