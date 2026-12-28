/**
 * Spanish texts of the `news` area.
 *
 * @module shared/i18n/translate/es/news
 */
import { CLIENT_1_ES } from './client-1'
import { CLIENT_2_ES } from './client-2'
import { PAGES_1_ES } from './pages-1'
import { PAGES_2_ES } from './pages-2'
import { PAGES_3_ES } from './pages-3'
import { PAGES_4_ES } from './pages-4'
import { PAGES_5_ES } from './pages-5'

export const NEWS_ES: Record<string, string> = {
  ...PAGES_1_ES,
  ...PAGES_2_ES,
  ...PAGES_3_ES,
  ...PAGES_4_ES,
  ...PAGES_5_ES,
  ...CLIENT_1_ES,
  ...CLIENT_2_ES,
}

/** Texts of this area that browser scripts or islands draw. */
export const NEWS_CLIENT: string[] = [
  'Published {date}',
  'ago',
  'Readers see it right away.',
  '1 doubt is still open. Publishing says you checked them.',
  '{count} doubts are still open. Publishing says you checked them.',
  'Publish this article?',
  'Publish',
  'Take this article off the site?',
  'It goes back to the queue.',
  'Unpublish',
  'Replace your edits?',
  'Your unsaved changes will be lost.',
  'Rewrite',
  'Save with {count} warnings?',
  'Publish with {count} warnings?',
  'Save anyway',
  'Publish anyway',
  'Replace the text a person edited?',
  'Replace it',
  'Working…',
  'Failed',
  'Showing {name}',
  'Nothing waiting',
  'Leave without saving?',
  'Leave',
  'No model answered: plain template written',
  'Saved',
  'Published',
  'Published::one',
  'Unpublished',
  'Discarded',
  'Rewritten',
  'Restored',
  'Readers may see the old page for up to 15 minutes.',
  'Undo',
  'You are not signed in as an editor any more.',
  'Too many AI requests. Wait a minute.',
  'Check these fields (no HTML, not empty): {fields}.',
  'That did not work. Your text is still here.',
  'No connection. Your text is still here.',
  'That article does not exist.',
  'Someone else changed this draft. Your text is still on this page: copy what you need, then reload.',
  'That action does not apply to this article now. Reload the page.',
  'This draft still has warnings.',
  'A person edited this text. Rewriting replaces it.',
  'That catalog entry is not one of this story.',
  'That image does not belong to the linked entry.',
  'Only English articles can be published.',
  'A story about an adult entry cannot be published.',
  'An article needs a headline and at least one paragraph.',
  'No draft was written.',
  'The sources or links of this story changed. Reload the page to see them before publishing.',
  'That story does not exist.',
  'This story is being written already.',
  'This story already has an article.',
  'This article cannot be rewritten.',
  'The sources carry nothing to write from.',
  'Too few facts for an article.',
  'Its source pages are read again later.',
  'No model answered. The text was kept.',
  'The draft changed while it was being written. Reload the page.',
]
