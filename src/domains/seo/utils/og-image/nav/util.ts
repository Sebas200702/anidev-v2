/**
 * Tab strip of a card: the entity page's own tabs, labels and counts.
 *
 * @module domains/seo/utils/og-image/nav
 * @remarks Ids and labels come from each page's tab constants, so the strip
 * on the card reads exactly like the page's (`OVERVIEW · TIMELINE · …`).
 * Counts are printed only where the card already knows them.
 */
import {
  ANIME_DETAIL_TAB_LABELS,
  ANIME_DETAIL_TABS,
} from '@anime/utils/anime-detail-tab/constants'
import {
  MANGA_PAGE_TAB_LABELS,
  MANGA_PAGE_TABS,
} from '@manga/utils/manga-page/constants'
import {
  ARTIST_TAB_LABELS,
  ARTIST_TABS,
} from '@music/utils/artist-page-tab/constants'
import {
  CHARACTER_PAGE_TABS,
  PEOPLE_TAB_LABELS,
  PERSON_PAGE_TABS,
} from '@people/constants'
import { MAGAZINE_PAGE_TABS } from '@producer/utils/magazine-page/constants'
import { STUDIO_PAGE_TABS } from '@producer/utils/studio-page/constants'
import type { OgSection } from '@seo/constants/og-image'
import type { OgNavTab } from '@seo/services/og-image/types'

type Labels = Readonly<Record<string, string>>

const PRODUCER_LABELS: Labels = {
  overview: 'Overview',
  anime: 'Anime',
  series: 'Series',
}

const TABS: Record<OgSection, readonly [readonly string[], Labels]> = {
  anime: [ANIME_DETAIL_TABS, ANIME_DETAIL_TAB_LABELS],
  manga: [MANGA_PAGE_TABS, MANGA_PAGE_TAB_LABELS],
  character: [CHARACTER_PAGE_TABS, PEOPLE_TAB_LABELS],
  staff: [PERSON_PAGE_TABS, PEOPLE_TAB_LABELS],
  studio: [STUDIO_PAGE_TABS, PRODUCER_LABELS],
  magazine: [MAGAZINE_PAGE_TABS, PRODUCER_LABELS],
  artist: [ARTIST_TABS, ARTIST_TAB_LABELS],
  music: [[], {}],
}

/** Stat key whose value the page prints next to a tab label. */
const COUNTS: Partial<Record<OgSection, Readonly<Record<string, string>>>> = {
  manga: { chapters: 'chapters' },
  staff: { credits: 'credits', roles: 'voices' },
  studio: { anime: 'anime' },
  magazine: { series: 'series' },
  artist: { songs: 'themes', anime: 'anime' },
}

/**
 * Tabs of an entity page, in nav order.
 *
 * @param section - Entity section
 * @param stats - Counts the loader produced (`themes`, `anime`, …)
 * @returns The strip, or `[]` for a page without tabs (songs)
 */
export const buildOgNav = (
  section: OgSection,
  stats: Readonly<Record<string, number>> = {}
): OgNavTab[] => {
  const [ids, labels] = TABS[section]
  const counts = COUNTS[section] ?? {}
  return ids.map((id) => {
    const count = counts[id] ? stats[counts[id]] : undefined
    return {
      id,
      label: labels[id] ?? id,
      ...(count ? { count } : {}),
    }
  })
}
