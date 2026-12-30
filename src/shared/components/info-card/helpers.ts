/**
 * Pure helpers of the information card.
 *
 * @module shared/components/info-card/helpers
 * @remarks Unknown data never draws: blanks are dropped, then whatever that
 * leaves empty.
 */
import type { InfoBlock, InfoGroup, InfoWord } from './types'
import { groupNumber } from '@shared/i18n/format/number'
import type { Locale } from '@shared/i18n/locales'

const hasText = (value: string) => value.trim() !== ''

const pruneBlock = (block: InfoBlock): InfoBlock | undefined => {
  switch (block.kind) {
    case 'figure':
      return hasText(block.value) ? block : undefined
    case 'stats': {
      const stats = block.stats.filter(({ value }) => hasText(value))
      return stats.length ? { ...block, stats } : undefined
    }
    case 'facts': {
      const facts = block.facts.filter(({ value }) => hasText(value))
      return facts.length ? { ...block, facts } : undefined
    }
    case 'cards':
      return block.cards.length ? block : undefined
    case 'words':
      return block.words.length ? block : undefined
  }
}

/** The groups with something to show. */
export const pruneGroups = (groups: InfoGroup[]): InfoGroup[] =>
  groups.flatMap((group) => {
    const blocks = group.blocks.flatMap((block) => pruneBlock(block) ?? [])
    return blocks.length ? [{ ...group, blocks }] : []
  })

/** Names as unlinked words, without blanks or repeats. */
export const toWords = (names: string[] = []): InfoWord[] =>
  [...new Set(names.filter(hasText))].map((name) => ({ name }))

/** A count with separators; empty when unknown or zero. */
export const formatFigure = (
  value: number | null | undefined,
  locale?: Locale
): string => (value && value > 0 ? groupNumber(locale, value) : '')
