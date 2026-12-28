/**
 * Showcase entry of the product landing.
 *
 * @module domains/search/showcase/entries-welcome
 */
import { parseSeasonPage } from '@anime/utils/calendar-url'
import { WelcomeSections } from '@search/components/welcome'
import { welcomePageFixture } from '@search/fixtures/welcome'
import { welcomeService } from '@search/services/welcome'
import type { ShowcaseEntry } from '@components/showcase'

const loadWelcome = async () => {
  const now = Date.now()
  const { season, year } = parseSeasonPage(new URLSearchParams(), now)
  const page = await welcomeService.getPage({ season, year, now })
  return page.works.length > 0 ? { page } : undefined
}

export const searchWelcomeShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'welcome-sections',
    title: 'WelcomeSections',
    owner: 'search',
    summary:
      'The product landing (/welcome): the opening carousel and its sections, with manga shown by its covers; a section without data is left out.',
    component: WelcomeSections,
    fixture: { page: welcomePageFixture },
    load: loadWelcome,
    controls: [{ name: 'page', label: 'Page data (JSON)', kind: 'json' }],
  },
]
