/**
 * Helpers of the player page layout.
 *
 * @module domains/player/components/player-page-layout/helpers
 */
import type { Crumb, TrailCrumb } from './types'

/**
 * Normalises a page trail: blank crumbs drop out and the last one becomes the
 * current page, without a link.
 *
 * @example
 * buildBreadcrumbTrail([{ label: 'Anime', href: '/anime' }, { label: 'Episode 7' }])
 */
export const buildBreadcrumbTrail = (
  crumbs: readonly Crumb[]
): TrailCrumb[] => {
  const kept = crumbs.filter(({ label }) => label.trim() !== '')
  return kept.map(({ label, href, titleEnglish, titleJapanese }, index) => {
    const isCurrent = index === kept.length - 1
    return {
      label,
      href: isCurrent ? undefined : href,
      ...(titleEnglish !== undefined && { titleEnglish }),
      ...(titleJapanese !== undefined && { titleJapanese }),
      isCurrent,
    }
  })
}
