/**
 * Showcase entry of the home closing CTA, part of the home entries.
 *
 * @module domains/search/showcase/entries-home-cta
 */
import {
  HomeSearchCta,
  pickHomeSearchPick,
} from '@search/components/home-search-cta'
import { homeSectionsService } from '@search/services/home-sections'
import type { ShowcaseEntry } from '@components/showcase'

/** The search CTA beside a title a live home draw features. */
const loadSearchCta = async () => {
  const sections = await homeSectionsService.getSections(Promise.resolve([]))
  return {
    headingId: 'showcase-search-cta',
    pick: pickHomeSearchPick(sections),
  }
}

/** The search CTA of the home. */
export const searchHomeCtaShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'home-search-cta',
    title: 'HomeSearchCta',
    owner: 'search',
    summary:
      'Home closing CTA: find by name or by screenshot, beside one featured anime.',
    component: HomeSearchCta,
    fixture: {
      headingId: 'showcase-search-cta',
      pick: {
        title: 'Kimi no Na wa.',
        meta: 'Movie · 2016',
        href: '/anime/32281/kimi-no-na-wa',
        bannerUrl: '/media/anime/32281/banner',
        posterUrl: '/media/anime/32281/poster/large?source=myanimelist',
      },
    },
    load: loadSearchCta,
    controls: [{ name: 'pick', label: 'Featured (JSON)', kind: 'json' }],
    presets: [{ label: 'no featured title', values: { pick: 'null' } }],
  },
]
