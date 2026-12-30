/**
 * Builds the top result card's view from a featured search result.
 *
 * @module domains/search/components/search-top-result/view
 * @remarks
 * Reuses the quick-search modal's row mapper and fact grid, so the card and
 * the modal preview always agree; {@link PARTS} adds what only the card
 * shows (context strip, headline number, extra actions).
 */
import { serverWords } from '@search/utils/server-words'
import type { Locale } from '@shared/i18n/locales'
import { getPersonName } from '@search/utils/person-row'
import type { FeaturedResult } from '@search/services/search-page'
import {
  getPreviewFacts,
  type QuickSearchPreview,
} from '@search/utils/preview-facts'
import { toQuickRows } from '@search/utils/search-rows'
import { PARTS } from './parts'
import type { TopResultView } from './types'
import { getVoiceLine } from './voice-line'

/**
 * The card view, or `undefined` when the card cannot be read as a row.
 *
 * @param featured - First result and its preview extras
 * @param label - Eyebrow (`Top match`, `#1 result`)
 * @param why - Why it leads (`Anime · best match`)
 */
export const buildTopResultView = (
  { type, card, preview }: FeaturedResult,
  label: string,
  why: string,
  locale?: Locale
): TopResultView | undefined => {
  const words = serverWords(locale)
  const [row] = toQuickRows(type, [card])
  if (!row) return undefined
  const extras = preview as QuickSearchPreview | undefined
  const ownPreview = extras?.type === type ? extras : undefined
  const parts = (
    PARTS[type] as (...args: unknown[]) => ReturnType<(typeof PARTS)['anime']>
  )(row, ownPreview, card as Record<string, unknown>, words)
  const previewImage =
    ownPreview && 'imageUrl' in ownPreview ? ownPreview.imageUrl : undefined
  const imageUrl = previewImage ?? row.imageUrl
  const previewTitleJapanese =
    ownPreview && 'titleJapanese' in ownPreview
      ? ownPreview.titleJapanese
      : undefined
  const voiceLine =
    ownPreview?.type === 'characters'
      ? getVoiceLine(ownPreview.voiceCast)
      : undefined
  return {
    label,
    why,
    title: row.title,
    titleEnglish: row.titleEnglish,
    titleJapanese: row.titleJapanese ?? previewTitleJapanese,
    subtitle: voiceLine ?? row.subtitle,
    href: row.href,
    imageUrl,
    shape: row.thumb,
    personName: getPersonName(row),
    isLogoArt: type === 'studios' || type === 'magazines',
    backdropUrl: parts.backdropUrl ?? imageUrl,
    status: row.status,
    badge: row.badge,
    tag: row.tag,
    facts: getPreviewFacts(row, ownPreview),
    synopsis: parts.synopsis,
    tags: parts.tags ?? [],
    context: parts.context,
    metric: parts.metric,
    actions: [
      { label: words.text('Open'), href: row.href },
      ...(parts.actions ?? []),
    ],
  }
}
