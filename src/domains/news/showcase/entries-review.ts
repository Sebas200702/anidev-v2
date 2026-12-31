/**
 * Showcase entries of the review queue's history and checks.
 *
 * @module domains/news/showcase/entries-review
 */
import type { ShowcaseEntry } from '@components/showcase'
import ReviewHistory from '@news/components/review-history/review-history.astro'
import ReviewStats from '@news/components/review-stats/review-stats.astro'
import ReviewUnchecked from '@news/components/review-unchecked/review-unchecked.astro'

const owner = 'news'

export const newsReviewShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'review-unchecked',
    title: 'ReviewUnchecked',
    owner,
    summary: 'Changed text without a verdict, and the button to check it.',
    component: ReviewUnchecked,
    fixture: { count: 2, isUnread: false },
    controls: [
      { name: 'count', label: 'Sentences', kind: 'number' },
      { name: 'isUnread', label: 'Never read', kind: 'boolean' },
    ],
  },
  {
    slug: 'review-history',
    title: 'ReviewHistory',
    owner,
    summary: 'What happened to an article, closed until asked for.',
    component: ReviewHistory,
    fixture: {
      entries: [
        {
          what: 'Edited',
          who: 'You',
          age: '2 h',
          at: '2026-12-26T12:00:00.000Z',
        },
        {
          what: 'Written',
          who: 'System',
          age: '5 h',
          at: '2026-12-26T09:00:00.000Z',
        },
      ],
    },
    controls: [{ name: 'entries', label: 'Entries', kind: 'json' }],
  },
  {
    slug: 'review-stats',
    title: 'ReviewStats',
    owner,
    summary: "The system's verdicts against the editor's decisions.",
    component: ReviewStats,
    fixture: {
      line: 'Would have published 12 · you published 9 as is, edited 2, discarded 1',
    },
    controls: [{ name: 'line', label: 'Line', kind: 'text' }],
  },
]
