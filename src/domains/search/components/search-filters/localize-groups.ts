/**
 * Translates the drawn labels of the filter groups; values and links stay.
 *
 * @module domains/search/components/search-filters/localize-groups
 */
import { translateLabel, type Words } from '@search/utils/localize-row'
import { serverWords } from '@search/utils/server-words'
import type { Locale } from '@shared/i18n/locales'
import type { FilterGroup } from './types'

const localizeGroup = (words: Words, group: FilterGroup): FilterGroup => ({
  ...group,
  label: translateLabel(words, group.label),
  options: group.options.map((option) => ({
    ...option,
    label: translateLabel(words, option.label),
  })),
  children: group.children?.map((child) => localizeGroup(words, child)),
})

export const localizeGroups = (
  groups: FilterGroup[],
  locale: Locale | undefined
): FilterGroup[] => {
  const words = serverWords(locale)
  return groups.map((group) => localizeGroup(words, group))
}
