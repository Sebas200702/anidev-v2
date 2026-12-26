/**
 * Showcase entry of the "Coming soon" notice.
 *
 * @module domains/anime/showcase/entries-coming-soon
 */
import ComingSoon from '@anime/components/coming-soon/coming-soon.astro'
import type { ShowcaseEntry } from '@components/showcase'

export const comingSoonEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'coming-soon',
    title: 'ComingSoon',
    owner: 'anime',
    summary:
      'Tag, date and countdown of an unaired episode; the date follows the viewer zone when the hour is known.',
    component: ComingSoon,
    fixture: {
      release: {
        airsAt: '2027-04-04T07:30:00.000Z',
        isEstimated: false,
        isDayKnown: true,
        isTimeKnown: true,
      },
      countdown: true,
    },
    controls: [
      { name: 'release.airsAt', label: 'Airs at (ISO)', kind: 'text' },
      { name: 'release.isEstimated', label: 'Estimated', kind: 'boolean' },
      { name: 'release.isDayKnown', label: 'Day known', kind: 'boolean' },
      { name: 'release.isTimeKnown', label: 'Hour known', kind: 'boolean' },
      { name: 'countdown', label: 'Countdown', kind: 'boolean' },
    ],
  },
]
