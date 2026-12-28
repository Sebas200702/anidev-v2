/**
 * Pure helpers behind the AnimeTimeline full view.
 *
 * @module domains/anime/components/anime-timeline/helpers
 */
import { getWatchOrderMeta } from '@anime/components/anime-watch-order/helpers'
import type { AnimeTimeline, AnimeTimelineBranchKind } from '@anime/types'
import type { OrderListEntry } from '@components/order-list/types'
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { TimelineGroup } from './types'

/**
 * Groups the main path with the branches hanging off each entry, keeping
 * the branches' order. A branch whose anchor is no longer in the chain
 * stays on the first entry instead of disappearing.
 */
export const groupTimelineByAnchor = ({
  main,
  branches,
}: AnimeTimeline): TimelineGroup[] => {
  const groups: TimelineGroup[] = main.map((entry) => ({
    entry,
    branches: [],
  }))
  const byMalId = new Map(groups.map((group) => [group.entry.malId, group]))
  for (const branch of branches) {
    const group = byMalId.get(branch.anchorMalId) ?? groups[0]
    group?.branches.push(branch)
  }
  return groups
}

const KIND_LABELS: Record<AnimeTimelineBranchKind, string> = {
  'side-story': 'Side story',
  alternative: 'Alternative',
}

/** Visible label of a branch kind. */
export const getBranchKindLabel = (
  kind: AnimeTimelineBranchKind,
  locale?: Locale
): string => translator(locale)(KIND_LABELS[kind])

/** `Fall 2023` as its year and season; either may be unknown. */
const splitPremiere = (premiered: string | null) => {
  const year = premiered?.match(/\d{4}/)?.[0]
  const season = premiered?.replace(year ?? '', '').trim()
  return { year, season: season || undefined }
}

/**
 * The watch order as the shared order list draws it: main titles in order,
 * each with its side stories and alternatives.
 */
export const toOrderListEntries = (
  timeline: AnimeTimeline,
  locale?: Locale
): OrderListEntry[] =>
  groupTimelineByAnchor(timeline).map(({ entry, branches }) => ({
    href: entry.href,
    title: entry.title,
    titleEnglish: entry.titleEnglish,
    imageUrl: entry.smallImageUrl,
    ...splitPremiere(entry.premiered),
    type: entry.type ?? undefined,
    count: entry.episodes ? `${entry.episodes} EP` : undefined,
    isCurrent: entry.isCurrent,
    side: branches.map((branch) => ({
      href: branch.href,
      title: branch.title,
      titleEnglish: branch.titleEnglish,
      imageUrl: branch.smallImageUrl,
      meta: localizeValue(
        locale,
        `${getBranchKindLabel(branch.kind, locale)} · ${getWatchOrderMeta(branch)}`
      ),
    })),
  }))
